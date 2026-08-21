'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, getApiError } from '@/lib/api';
import { Card, PageHeader, Spinner, EmptyState } from '@/components/ui/card';
import { DataTable, Pagination, type Column } from '@/components/ui/data-table';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Input, Select, Textarea } from '@/components/ui/input';
import { formatIDRFull, formatDate } from '@/lib/utils';

interface Campaign {
  id: string;
  name: string;
  type: string;
  status: string;
  budget: number;
  startDate?: string;
  endDate?: string;
  targetAudience?: number;
  _count?: { leads: number };
}

export default function CampaignsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', type: 'EMAIL', budget: 0, targetAudience: 0, description: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['campaigns', page],
    queryFn: async () => (await api.get('/campaigns', { params: { page, limit: 15 } })).data,
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/campaigns', {
        ...form,
        budget: Number(form.budget),
        targetAudience: Number(form.targetAudience),
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 90 * 24 * 3600 * 1000).toISOString(),
      });
      setCreateOpen(false);
      setForm({ name: '', type: 'EMAIL', budget: 0, targetAudience: 0, description: '' });
      qc.invalidateQueries({ queryKey: ['campaigns'] });
    } catch (err) {
      setError(getApiError(err));
    }
  }

  const columns: Column<Campaign>[] = [
    {
      key: 'name',
      header: 'Campaign',
      render: (c) => (
        <div>
          <p className="font-medium text-primary">{c.name}</p>
          <p className="text-caption text-on-surface-variant">{c.type.replace(/_/g, ' ')}</p>
        </div>
      ),
    },
    { key: 'budget', header: 'Budget', sortable: true, render: (c) => <span className="tnum font-medium">{formatIDRFull(c.budget)}</span> },
    { key: 'period', header: 'Period', render: (c) => <span className="text-caption">{formatDate(c.startDate)} → {formatDate(c.endDate)}</span> },
    { key: 'leads', header: 'Leads', render: (c) => <span className="tnum">{c._count?.leads ?? 0}</span> },
    { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
  ];

  return (
    <div>
      <PageHeader
        title="Marketing Campaigns"
        subtitle="Track campaign spend and lead generation."
        actions={<Button icon="add" onClick={() => setCreateOpen(true)}>New Campaign</Button>}
      />
      <Card>
        {isLoading ? (
          <Spinner />
        ) : !data?.data?.length ? (
          <EmptyState icon="campaign" title="No campaigns found" />
        ) : (
          <>
            <DataTable columns={columns} data={data.data} />
            <Pagination page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} onPage={setPage} />
          </>
        )}
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New Campaign">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Campaign Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Select label="Type" options={['EMAIL', 'SOCIAL_MEDIA', 'EVENT', 'ADVERTISEMENT', 'WEBINAR', 'CONTENT_MARKETING'].map((v) => ({ value: v, label: v.replace(/_/g, ' ') }))} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Budget (IDR)" type="number" min={0} required value={form.budget} onChange={(e) => setForm({ ...form, budget: Number(e.target.value) })} />
            <Input label="Target Audience" type="number" min={0} value={form.targetAudience} onChange={(e) => setForm({ ...form, targetAudience: Number(e.target.value) })} />
          </div>
          <Textarea label="Description" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          {error && <p className="text-body-sm text-error">{error}</p>}
          <div className="flex justify-end space-x-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Create Campaign</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
