'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, getApiError } from '@/lib/api';
import { PageHeader, Spinner, EmptyState, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { formatIDR, formatDate } from '@/lib/utils';

const STAGES = [
  { key: 'NEW', label: 'New', color: 'bg-slate-400' },
  { key: 'QUALIFICATION', label: 'Qualification', color: 'bg-blue-500' },
  { key: 'NEEDS_ANALYSIS', label: 'Needs Analysis', color: 'bg-purple-500' },
  { key: 'PROPOSAL', label: 'Proposal', color: 'bg-amber-500' },
  { key: 'NEGOTIATION', label: 'Negotiation', color: 'bg-orange-500' },
  { key: 'WON', label: 'Won', color: 'bg-emerald-500' },
  { key: 'LOST', label: 'Lost', color: 'bg-red-400' },
] as const;

interface PipelineOpp {
  id: string;
  name: string;
  opportunityCode: string;
  amount: number;
  probability: number;
  expectedCloseDate?: string;
  customer?: { companyName: string };
}

export default function PipelinePage() {
  const qc = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', customerId: '', amount: 0, probability: 10, expectedCloseDate: '', source: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['pipeline'],
    queryFn: async () => (await api.get('/opportunities/pipeline')).data,
  });

  const { data: customers } = useQuery({
    queryKey: ['customers', 'all'],
    queryFn: async () => (await api.get('/customers?limit=100')).data,
  });

  const pipeline: Array<{ stage: string; count: number; totalAmount: number; opportunities: PipelineOpp[] }> =
    data?.pipeline ?? [];

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/opportunities', {
        ...form,
        amount: Number(form.amount),
        expectedCloseDate: form.expectedCloseDate || undefined,
      });
      setCreateOpen(false);
      setForm({ name: '', customerId: '', amount: 0, probability: 10, expectedCloseDate: '', source: '' });
      qc.invalidateQueries({ queryKey: ['pipeline'] });
    } catch (err) {
      setError(getApiError(err));
    }
  }

  if (isLoading) return <Spinner />;

  return (
    <div>
      <PageHeader
        title="Sales Pipeline"
        subtitle="Drag-free stage board. Weighted value = amount × probability."
        actions={<Button icon="add" onClick={() => setCreateOpen(true)}>New Opportunity</Button>}
      />

      <div className="flex gap-3 overflow-x-auto pb-4">
        {STAGES.map((stage) => {
          const col = pipeline.find((p) => p.stage === stage.key);
          return (
            <div
              key={stage.key}
              className="flex flex-col w-[300px] shrink-0 bg-surface-container-low/50 rounded-xl border border-outline-variant/50"
            >
              <div className="p-3 border-b border-outline-variant/50">
                <div className="flex justify-between items-center mb-1">
                  <h3 className="font-semibold text-[12px] uppercase tracking-wider text-on-surface flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${stage.color}`} /> {stage.label}
                  </h3>
                  <span className="text-caption text-on-surface-variant bg-surface-dim px-2 py-0.5 rounded-full">
                    {col?.count ?? 0}
                  </span>
                </div>
                <div className="text-body-md text-on-surface-variant tnum">{formatIDR(col?.totalAmount ?? 0)}</div>
              </div>
              <div className="flex-1 p-2 space-y-2 min-h-[120px] max-h-[calc(100vh-320px)] overflow-y-auto">
                {(col?.opportunities ?? []).map((o) => (
                  <div
                    key={o.id}
                    className="bg-white border border-outline-variant rounded-lg p-3 hover:border-primary/50 relative overflow-hidden shadow-sm"
                  >
                    <div className={`absolute left-0 top-0 bottom-0 w-1 ${stage.color}`} />
                    <div className="flex justify-between items-start mb-1 pl-2 gap-2">
                      <div className="text-tabular text-primary truncate">{o.name}</div>
                      <div className="text-caption text-on-surface-variant bg-surface-container-low px-1.5 rounded shrink-0 tnum">
                        {o.probability}%
                      </div>
                    </div>
                    <div className="text-body-sm font-medium pl-2 mb-2 truncate">{o.customer?.companyName ?? '-'}</div>
                    <div className="flex justify-between items-center pl-2 mt-3 pt-3 border-t border-outline-variant/30">
                      <div className="font-semibold text-label text-on-surface tnum">{formatIDR(o.amount)}</div>
                      {o.expectedCloseDate && (
                        <div className="flex items-center gap-1 text-caption text-on-surface-variant">
                          <Icon name="calendar_today" size={14} />
                          {formatDate(o.expectedCloseDate)}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {!col?.count && (
                  <div className="border-2 border-dashed border-outline-variant/30 rounded-lg h-24 flex items-center justify-center opacity-50">
                    <span className="text-body-sm text-on-surface-variant">No deals</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New Opportunity">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Opportunity Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Select
            label="Customer"
            required
            options={[{ value: '', label: 'Select customer...' }, ...(customers?.data ?? []).map((c: any) => ({ value: c.id, label: c.companyName }))]}
            value={form.customerId}
            onChange={(e) => setForm({ ...form, customerId: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Amount (IDR)" type="number" min={0} required value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} />
            <Input label="Probability (%)" type="number" min={0} max={100} value={form.probability} onChange={(e) => setForm({ ...form, probability: Number(e.target.value) })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Expected Close Date" type="date" value={form.expectedCloseDate} onChange={(e) => setForm({ ...form, expectedCloseDate: e.target.value })} />
            <Input label="Source" placeholder="Website, Referral..." value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} />
          </div>
          {error && <p className="text-body-sm text-error">{error}</p>}
          <div className="flex justify-end space-x-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Create</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
