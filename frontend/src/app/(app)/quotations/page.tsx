'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, getApiError } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';
import { Card, PageHeader, Spinner, EmptyState } from '@/components/ui/card';
import { DataTable, Pagination, SearchInput, type Column } from '@/components/ui/data-table';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Input, Select, Textarea } from '@/components/ui/input';
import { formatIDRFull, formatDate } from '@/lib/utils';

interface Quotation {
  id: string;
  quotationNumber: string;
  status: string;
  grandTotal: number;
  discountPercent: number;
  validUntil?: string;
  customer?: { companyName: string };
  owner?: { firstName: string; lastName: string };
}

interface ItemRow {
  productId: string;
  quantity: number;
}

export default function QuotationsPage() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<ItemRow[]>([]);
  const [form, setForm] = useState({ customerId: '', opportunityId: '', discountPercent: 0, paymentTerms: 'Net 30 days', notes: '' });
  const [actionTarget, setActionTarget] = useState<{ q: Quotation; action: 'approve' | 'reject' } | null>(null);
  const [comments, setComments] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['quotations', page, search, status],
    queryFn: async () =>
      (await api.get('/quotations', { params: { page, limit: 15, search: search || undefined, status: status || undefined } })).data,
  });

  const { data: customers } = useQuery({
    queryKey: ['customers', 'all'],
    queryFn: async () => (await api.get('/customers?limit=100')).data,
    enabled: createOpen,
  });

  const { data: products } = useQuery({
    queryKey: ['products', 'all'],
    queryFn: async () => (await api.get('/products?limit=100')).data,
    enabled: createOpen,
  });

  const { data: opportunities } = useQuery({
    queryKey: ['opportunities', 'for-quotation', form.customerId],
    queryFn: async () =>
      (await api.get(`/opportunities?customerId=${form.customerId}&limit=50`)).data,
    enabled: createOpen && !!form.customerId,
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/quotations', {
        ...form,
        discountPercent: Number(form.discountPercent),
        items: items.filter((i) => i.productId),
      });
      setCreateOpen(false);
      setItems([]);
      setForm({ customerId: '', opportunityId: '', discountPercent: 0, paymentTerms: 'Net 30 days', notes: '' });
      qc.invalidateQueries({ queryKey: ['quotations'] });
    } catch (err) {
      setError(getApiError(err));
    }
  }

  async function doAction(q: Quotation, action: 'submit' | 'send' | 'accept' | 'cancel') {
    try {
      if (action === 'cancel') {
        await api.post(`/quotations/${q.id}/cancel`, {});
      } else {
        await api.post(`/quotations/${q.id}/${action}`);
      }
      qc.invalidateQueries({ queryKey: ['quotations'] });
    } catch (err) {
      alert(getApiError(err));
    }
  }

  async function handleApproval(e: React.FormEvent) {
    e.preventDefault();
    if (!actionTarget) return;
    setError(null);
    try {
      await api.post(`/quotations/${actionTarget.q.id}/${actionTarget.action}`, { comments });
      setActionTarget(null);
      setComments('');
      qc.invalidateQueries({ queryKey: ['quotations'] });
    } catch (err) {
      setError(getApiError(err));
    }
  }

  const canApprove = user?.role === 'SALES_MANAGER' || user?.role === 'SUPER_ADMIN';

  const columns: Column<Quotation>[] = [
    {
      key: 'quotationNumber',
      header: 'Quotation',
      render: (q) => (
        <div>
          <p className="font-medium text-primary">{q.quotationNumber}</p>
          <p className="text-caption text-on-surface-variant">{q.customer?.companyName}</p>
        </div>
      ),
    },
    { key: 'owner', header: 'Owner', render: (q) => (q.owner ? `${q.owner.firstName} ${q.owner.lastName}` : '-') },
    { key: 'discountPercent', header: 'Discount', render: (q) => <span className="tnum">{q.discountPercent}%</span> },
    { key: 'grandTotal', header: 'Total', sortable: true, render: (q) => <span className="tnum font-medium">{formatIDRFull(q.grandTotal)}</span> },
    { key: 'validUntil', header: 'Valid Until', render: (q) => formatDate(q.validUntil) },
    { key: 'status', header: 'Status', render: (q) => <StatusBadge status={q.status} /> },
    {
      key: 'actions',
      header: '',
      render: (q) => (
        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
          {q.status === 'DRAFT' && (
            <Button size="sm" variant="secondary" onClick={() => doAction(q, 'submit')}>Submit</Button>
          )}
          {(q.status === 'PENDING_APPROVAL') && canApprove && (
            <>
              <Button size="sm" onClick={() => setActionTarget({ q, action: 'approve' })}>Approve</Button>
              <Button size="sm" variant="danger" onClick={() => setActionTarget({ q, action: 'reject' })}>Reject</Button>
            </>
          )}
          {q.status === 'APPROVED' && (
            <Button size="sm" variant="secondary" onClick={() => doAction(q, 'send')}>Send</Button>
          )}
          {q.status === 'SENT' && (
            <Button size="sm" variant="secondary" onClick={() => doAction(q, 'accept')}>Mark Accepted</Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Quotations"
        subtitle="Discounts above 10% require Sales Manager approval before sending."
        actions={<Button icon="add" onClick={() => setCreateOpen(true)}>New Quotation</Button>}
      />

      <Card>
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b border-outline-variant">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search quotations..." />
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="px-3 py-1.5 border border-outline-variant rounded text-body-sm bg-white">
            <option value="">All Statuses</option>
            {['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'SENT', 'ACCEPTED', 'REJECTED', 'CANCELLED'].map((s) => (
              <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>
        {isLoading ? (
          <Spinner />
        ) : !data?.data?.length ? (
          <EmptyState icon="request_quote" title="No quotations found" />
        ) : (
          <>
            <DataTable columns={columns} data={data.data} />
            <Pagination page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} onPage={setPage} />
          </>
        )}
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New Quotation" size="lg">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Customer"
              required
              options={[{ value: '', label: 'Select customer...' }, ...(customers?.data ?? []).map((c: any) => ({ value: c.id, label: c.companyName }))]}
              value={form.customerId}
              onChange={(e) => { setForm({ ...form, customerId: e.target.value, opportunityId: '' }); }}
            />
            <Select
              label="Opportunity"
              required
              options={[
                { value: '', label: form.customerId ? 'Select opportunity...' : 'Select customer first' },
                ...(opportunities?.data ?? [])
                  .filter((o: any) => !['WON', 'LOST'].includes(o.stage))
                  .map((o: any) => ({ value: o.id, label: `${o.name} (${formatIDRFull(o.amount)})` })),
              ]}
              value={form.opportunityId}
              onChange={(e) => setForm({ ...form, opportunityId: e.target.value })}
            />
          </div>

          <div>
            <p className="font-label text-label text-on-surface mb-2">Line Items</p>
            <div className="space-y-2">
              {items.map((item, idx) => (
                <div key={idx} className="flex gap-2 items-end">
                  <div className="flex-1">
                    <Select
                      options={[{ value: '', label: 'Select product...' }, ...(products?.data ?? []).map((p: any) => ({ value: p.id, label: `${p.name} — ${formatIDRFull(p.price)}` }))]}
                      value={item.productId}
                      onChange={(e) => setItems(items.map((it, i) => (i === idx ? { ...it, productId: e.target.value } : it)))}
                    />
                  </div>
                  <div className="w-24">
                    <Input type="number" min={1} placeholder="Qty" value={item.quantity} onChange={(e) => setItems(items.map((it, i) => (i === idx ? { ...it, quantity: Number(e.target.value) } : it)))} />
                  </div>
                  <Button type="button" variant="ghost" icon="delete" onClick={() => setItems(items.filter((_, i) => i !== idx))} />
                </div>
              ))}
            </div>
            <Button type="button" variant="ghost" size="sm" icon="add" className="mt-2" onClick={() => setItems([...items, { productId: '', quantity: 1 }])}>
              Add Item
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input label="Discount (%)" type="number" min={0} max={100} value={form.discountPercent} onChange={(e) => setForm({ ...form, discountPercent: Number(e.target.value) })} />
            <Input label="Payment Terms" value={form.paymentTerms} onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })} />
          </div>
          <Textarea label="Notes" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          {Number(form.discountPercent) > 10 && (
            <div className="bg-warning-bg text-warning rounded p-3 text-body-sm flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L1 21h22L12 2zm0 4l7.53 13H4.47L12 6z"/></svg>
              Discount above 10% — this quotation will require manager approval on submit.
            </div>
          )}
          {error && <p className="text-body-sm text-error">{error}</p>}
          <div className="flex justify-end space-x-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Create Draft</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!actionTarget} onClose={() => setActionTarget(null)} title={actionTarget?.action === 'approve' ? 'Approve Quotation' : 'Reject Quotation'} size="sm">
        <form onSubmit={handleApproval} className="space-y-4">
          <p className="text-body-sm text-on-surface-variant">
            {actionTarget?.q.quotationNumber} — {formatIDRFull(actionTarget?.q.grandTotal ?? 0)}
          </p>
          <Textarea label="Comments" required rows={3} value={comments} onChange={(e) => setComments(e.target.value)} placeholder="Reason for this decision..." />
          {error && <p className="text-body-sm text-error">{error}</p>}
          <div className="flex justify-end space-x-2">
            <Button type="button" variant="secondary" onClick={() => setActionTarget(null)}>Cancel</Button>
            <Button type="submit" variant={actionTarget?.action === 'approve' ? 'primary' : 'danger'}>
              {actionTarget?.action === 'approve' ? 'Approve' : 'Reject'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
