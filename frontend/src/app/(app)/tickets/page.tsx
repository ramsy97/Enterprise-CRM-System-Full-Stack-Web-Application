'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, getApiError } from '@/lib/api';
import { Card, PageHeader, Spinner, EmptyState } from '@/components/ui/card';
import { DataTable, Pagination, SearchInput, type Column } from '@/components/ui/data-table';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Input, Select, Textarea } from '@/components/ui/input';
import { formatDateTime } from '@/lib/utils';

interface Ticket {
  id: string;
  ticketNumber: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  slaStatus: string;
  slaDeadline?: string;
  createdAt: string;
  customer?: { companyName: string };
  assignedTo?: { firstName: string; lastName: string };
}

export default function TicketsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [detail, setDetail] = useState<Ticket | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [resolution, setResolution] = useState('');
  const [form, setForm] = useState({ subject: '', description: '', category: 'Technical Support', priority: 'MEDIUM', customerId: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['tickets', page, search, status],
    queryFn: async () =>
      (await api.get('/tickets', { params: { page, limit: 15, search: search || undefined, status: status || undefined } })).data,
  });

  const { data: customers } = useQuery({
    queryKey: ['customers', 'all'],
    queryFn: async () => (await api.get('/customers?limit=100')).data,
    enabled: createOpen,
  });

  const { data: detailData } = useQuery({
    queryKey: ['tickets', detail?.id],
    queryFn: async () => (await api.get(`/tickets/${detail!.id}`)).data,
    enabled: !!detail,
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/tickets', form);
      setCreateOpen(false);
      setForm({ subject: '', description: '', category: 'Technical Support', priority: 'MEDIUM', customerId: '' });
      qc.invalidateQueries({ queryKey: ['tickets'] });
    } catch (err) {
      setError(getApiError(err));
    }
  }

  async function addComment() {
    if (!detail || !comment.trim()) return;
    try {
      await api.post(`/tickets/${detail.id}/comments`, { content: comment });
      setComment('');
      qc.invalidateQueries({ queryKey: ['tickets', detail.id] });
    } catch (err) {
      alert(getApiError(err));
    }
  }

  async function resolveTicket() {
    if (!detail) return;
    try {
      await api.post(`/tickets/${detail.id}/resolve`, { resolution });
      setDetail(null);
      setResolution('');
      qc.invalidateQueries({ queryKey: ['tickets'] });
    } catch (err) {
      alert(getApiError(err));
    }
  }

  const columns: Column<Ticket>[] = [
    {
      key: 'subject',
      header: 'Ticket',
      render: (t) => (
        <div>
          <p className="font-medium text-primary truncate max-w-[280px]">{t.subject}</p>
          <p className="text-caption text-on-surface-variant">{t.ticketNumber} · {t.customer?.companyName}</p>
        </div>
      ),
    },
    { key: 'category', header: 'Category', render: (t) => t.category },
    { key: 'priority', header: 'Priority', render: (t) => <StatusBadge status={t.priority} /> },
    { key: 'status', header: 'Status', render: (t) => <StatusBadge status={t.status} /> },
    {
      key: 'slaStatus',
      header: 'SLA',
      render: (t) => (
        <div className="flex items-center gap-1.5">
          <StatusBadge status={t.slaStatus} />
          {t.slaDeadline && ['ON_TRACK', 'AT_RISK', 'BREACHED'].includes(t.slaStatus) && (
            <span className="text-caption text-on-surface-variant">{formatDateTime(t.slaDeadline)}</span>
          )}
        </div>
      ),
    },
    { key: 'assignedTo', header: 'Agent', render: (t) => (t.assignedTo ? `${t.assignedTo.firstName} ${t.assignedTo.lastName}` : 'Unassigned') },
  ];

  return (
    <div>
      <PageHeader
        title="Support Tickets"
        subtitle="SLA: Critical 4h · High 8h · Medium 24h · Low 72h"
        actions={<Button icon="add" onClick={() => setCreateOpen(true)}>New Ticket</Button>}
      />

      <Card>
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b border-outline-variant">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search tickets..." />
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="px-3 py-1.5 border border-outline-variant rounded text-body-sm bg-white">
            <option value="">All Statuses</option>
            {['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'].map((s) => (
              <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>
        {isLoading ? (
          <Spinner />
        ) : !data?.data?.length ? (
          <EmptyState icon="support_agent" title="No tickets found" />
        ) : (
          <>
            <DataTable columns={columns} data={data.data} onRowClick={(t) => setDetail(t)} />
            <Pagination page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} onPage={setPage} />
          </>
        )}
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New Ticket">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Subject" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          <Textarea label="Description" required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <Select
            label="Customer"
            required
            options={[{ value: '', label: 'Select customer...' }, ...(customers?.data ?? []).map((c: any) => ({ value: c.id, label: c.companyName }))]}
            value={form.customerId}
            onChange={(e) => setForm({ ...form, customerId: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <Select label="Category" options={['Technical Support', 'Billing', 'How-to Question', 'Feature Request'].map((v) => ({ value: v, label: v }))} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            <Select label="Priority" options={['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((v) => ({ value: v, label: v }))} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} />
          </div>
          {error && <p className="text-body-sm text-error">{error}</p>}
          <div className="flex justify-end space-x-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Create Ticket</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail ? `${detail.ticketNumber}: ${detail.subject}` : ''} size="lg">
        {detailData && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 items-center">
              <StatusBadge status={detailData.priority} />
              <StatusBadge status={detailData.status} />
              <StatusBadge status={detailData.slaStatus} />
              <span className="text-caption text-on-surface-variant ml-auto">Created {formatDateTime(detailData.createdAt)}</span>
            </div>
            <p className="text-body-md text-on-surface bg-surface-container-low rounded p-3">{detailData.description}</p>

            {['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_CUSTOMER'].includes(detailData.status) && (
              <div className="space-y-2">
                <Textarea label="Resolution" rows={2} value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="Describe how this was resolved..." />
                <Button size="sm" icon="check_circle" onClick={resolveTicket}>Mark Resolved</Button>
              </div>
            )}

            <div>
              <p className="font-label text-label uppercase text-on-surface mb-2">Comments</p>
              <div className="space-y-2 mb-3">
                {(detailData.comments ?? []).map((c: any) => (
                  <div key={c.id} className="bg-surface-container-low/60 rounded p-2.5">
                    <p className="text-body-sm">{c.content}</p>
                    <p className="text-[10px] text-outline mt-1">
                      {c.author?.firstName} {c.author?.lastName} · {formatDateTime(c.createdAt)}
                    </p>
                  </div>
                ))}
                {(!detailData.comments?.length) && <p className="text-body-sm text-on-surface-variant">No comments yet.</p>}
              </div>
              <div className="flex gap-2">
                <input
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Add a comment..."
                  className="flex-1 px-3 py-2 border border-outline-variant rounded text-body-sm focus:outline-none focus:border-primary"
                />
                <Button size="sm" onClick={addComment}>Post</Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
