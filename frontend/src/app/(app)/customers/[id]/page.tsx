'use client';

import { use } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, Spinner, EmptyState } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { formatIDRFull, formatDate, formatDateTime } from '@/lib/utils';
import { Icon } from '@/components/ui/icon';

const TIMELINE_ICONS: Record<string, string> = {
  LEAD_CREATED: 'person_add',
  LEAD_STATUS_CHANGED: 'update',
  LEAD_CONVERTED: 'swap_horiz',
  OPPORTUNITY_CREATED: 'add_business',
  OPPORTUNITY_STAGE_CHANGED: 'trending_up',
  ACTIVITY_COMPLETED: 'check_circle',
  QUOTATION_CREATED: 'request_quote',
  QUOTATION_APPROVED: 'task_alt',
  TICKET_CREATED: 'confirmation_number',
  TICKET_RESOLVED: 'verified',
};

export default function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();

  const { data: customer, isLoading } = useQuery({
    queryKey: ['customers', id],
    queryFn: async () => (await api.get(`/customers/${id}`)).data,
  });

  const { data: contacts } = useQuery({
    queryKey: ['contacts', 'customer', id],
    queryFn: async () => (await api.get(`/contacts?customerId=${id}&limit=50`)).data,
  });

  const { data: opportunities } = useQuery({
    queryKey: ['opportunities', 'customer', id],
    queryFn: async () => (await api.get(`/opportunities?customerId=${id}&limit=20`)).data,
  });

  const { data: timeline } = useQuery({
    queryKey: ['timeline', id],
    queryFn: async () => (await api.get(`/customers/${id}/timeline`)).data,
  });

  if (isLoading || !customer) return <Spinner />;

  return (
    <div className="space-y-gutter">
      <div className="flex items-center space-x-2 text-body-sm text-on-surface-variant mb-4">
        <Link href="/customers" className="hover:text-primary">Customers</Link>
        <Icon name="chevron_right" size={16} />
        <span className="font-medium text-on-surface">{customer.companyName}</span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-gutter">
        <div className="xl:col-span-2 space-y-gutter">
          <Card>
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="text-section-header font-semibold">{customer.companyName}</h2>
                  <p className="text-caption text-on-surface-variant mt-0.5">{customer.customerCode}</p>
                </div>
                <StatusBadge status={customer.status} />
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-body-sm">
                <div><p className="text-caption text-on-surface-variant uppercase">Type</p><p className="mt-0.5">{customer.customerType}</p></div>
                <div><p className="text-caption text-on-surface-variant uppercase">Industry</p><p className="mt-0.5">{customer.industry ?? '-'}</p></div>
                <div><p className="text-caption text-on-surface-variant uppercase">City</p><p className="mt-0.5">{customer.city ?? '-'}</p></div>
                <div><p className="text-caption text-on-surface-variant uppercase">Revenue</p><p className="mt-0.5 tnum font-medium">{formatIDRFull(customer.revenue)}</p></div>
                <div><p className="text-caption text-on-surface-variant uppercase">Phone</p><p className="mt-0.5 tnum">{customer.phone ?? '-'}</p></div>
                <div><p className="text-caption text-on-surface-variant uppercase">Email</p><p className="mt-0.5 truncate">{customer.email ?? '-'}</p></div>
                <div className="col-span-2"><p className="text-caption text-on-surface-variant uppercase">Address</p><p className="mt-0.5">{customer.address ?? '-'}</p></div>
              </div>
            </div>
          </Card>

          <Card title={`Contacts (${contacts?.meta?.total ?? 0})`}>
            <div className="divide-y divide-outline-variant/60">
              {(contacts?.data ?? []).map((c: any) => (
                <div key={c.id} className="flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-primary/10 text-primary text-caption font-semibold flex items-center justify-center">
                      {c.firstName[0]}{c.lastName?.[0] ?? ''}
                    </span>
                    <div>
                      <p className="text-body-sm font-medium">
                        {c.firstName} {c.lastName}
                        {c.isPrimary && <span className="ml-2 text-[10px] font-semibold uppercase text-primary">Primary</span>}
                      </p>
                      <p className="text-caption text-on-surface-variant">{c.position ?? '-'}</p>
                    </div>
                  </div>
                  <div className="text-right text-caption text-on-surface-variant">
                    <p>{c.email}</p>
                    <p className="tnum">{c.phone}</p>
                  </div>
                </div>
              ))}
              {(!contacts?.data?.length) && <EmptyState icon="contacts" title="No contacts" />}
            </div>
          </Card>

          <Card title={`Opportunities (${opportunities?.meta?.total ?? 0})`}>
            <div className="divide-y divide-outline-variant/60">
              {(opportunities?.data ?? []).map((o: any) => (
                <div key={o.id} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="text-body-sm font-medium">{o.name}</p>
                    <p className="text-caption text-on-surface-variant">{o.opportunityCode} · close {formatDate(o.expectedCloseDate)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-tabular tnum">{formatIDRFull(o.amount)}</span>
                    <StatusBadge status={o.stage} />
                  </div>
                </div>
              ))}
              {(!opportunities?.data?.length) && <EmptyState icon="trending_up" title="No opportunities" />}
            </div>
          </Card>
        </div>

        <Card title="Timeline">
          <div className="p-4">
            <div className="relative pl-6 space-y-5 before:absolute before:left-[7px] before:top-1 before:bottom-1 before:w-0.5 before:bg-outline-variant/60">
              {(timeline ?? []).map((t: any) => (
                <div key={t.id} className="relative">
                  <span className="absolute -left-6 top-0.5 w-4 h-4 rounded-full bg-white border-2 border-primary flex items-center justify-center">
                    <Icon name={TIMELINE_ICONS[t.type] ?? 'circle'} size={10} />
                  </span>
                  <p className="text-body-sm font-medium leading-snug">{t.title}</p>
                  {t.description && <p className="text-caption text-on-surface-variant mt-0.5">{t.description}</p>}
                  <p className="text-[10px] text-outline mt-0.5">{formatDateTime(t.createdAt)}</p>
                </div>
              ))}
              {(!timeline || timeline.length === 0) && <EmptyState icon="timeline" title="No activity yet" />}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
