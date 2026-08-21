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

interface Lead {
  id: string;
  leadCode: string;
  firstName: string;
  lastName: string;
  company: string;
  email: string;
  phone?: string;
  industry?: string;
  position?: string;
  score: number;
  scoreCategory: string;
  status: string;
  createdAt: string;
}

const STATUSES = ['NEW', 'CONTACTED', 'QUALIFIED', 'CONVERTED', 'UNQUALIFIED'].map((v) => ({ value: v, label: v }));

function ScoreBadge({ score }: { score: number }) {
  const tone = score >= 61 ? 'bg-error/10 text-error' : score >= 31 ? 'bg-warning-bg text-warning' : 'bg-surface-container-high text-on-surface-variant';
  return <span className={`inline-flex px-1.5 py-0.5 rounded font-semibold text-[11px] tnum ${tone}`}>{score}</span>;
}

export default function LeadsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [convertLead, setConvertLead] = useState<Lead | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ firstName: '', lastName: '', company: '', email: '', phone: '', industry: '', position: '' });
  const [convertForm, setConvertForm] = useState({ customerName: '', opportunityName: '', opportunityAmount: 0 });

  const { data: sources } = useQuery({
    queryKey: ['lead-sources'],
    queryFn: async () => (await api.get('/lead-sources?limit=50')).data,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['leads', page, search, status],
    queryFn: async () =>
      (await api.get('/leads', { params: { page, limit: 15, search: search || undefined, status: status || undefined } })).data,
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/leads', form);
      setCreateOpen(false);
      setForm({ firstName: '', lastName: '', company: '', email: '', phone: '', industry: '', position: '' });
      qc.invalidateQueries({ queryKey: ['leads'] });
    } catch (err) {
      setError(getApiError(err));
    }
  }

  async function handleConvert(e: React.FormEvent) {
    e.preventDefault();
    if (!convertLead) return;
    setError(null);
    try {
      await api.post(`/leads/${convertLead.id}/convert`, convertForm);
      setConvertLead(null);
      setConvertForm({ customerName: '', opportunityName: '', opportunityAmount: 0 });
      qc.invalidateQueries({ queryKey: ['leads'] });
    } catch (err) {
      setError(getApiError(err));
    }
  }

  const columns: Column<Lead>[] = [
    {
      key: 'name',
      header: 'Lead',
      render: (l) => (
        <div>
          <p className="font-medium text-on-surface">{l.firstName} {l.lastName}</p>
          <p className="text-caption text-on-surface-variant">{l.company}</p>
        </div>
      ),
    },
    { key: 'leadCode', header: 'Code', render: (l) => <span className="text-caption text-on-surface-variant">{l.leadCode}</span> },
    { key: 'email', header: 'Email', render: (l) => l.email },
    { key: 'industry', header: 'Industry', render: (l) => l.industry ?? '-' },
    { key: 'score', header: 'Score', sortable: true, render: (l) => <ScoreBadge score={l.score} /> },
    { key: 'scoreCategory', header: 'Category', render: (l) => <StatusBadge status={l.scoreCategory} /> },
    { key: 'status', header: 'Status', render: (l) => <StatusBadge status={l.status} /> },
    {
      key: 'actions',
      header: '',
      render: (l) =>
        l.status === 'QUALIFIED' ? (
          <Button
            size="sm"
            variant="secondary"
            icon="swap_horiz"
            onClick={(e) => {
              e.stopPropagation();
              setConvertLead(l);
              setConvertForm({
                customerName: l.company,
                opportunityName: `${l.company} - New Business`,
                opportunityAmount: 0,
              });
            }}
          >
            Convert
          </Button>
        ) : null,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Leads"
        subtitle="Track and qualify incoming leads. Score 61+ = Hot, 31-60 = Warm."
        actions={<Button icon="add" onClick={() => setCreateOpen(true)}>New Lead</Button>}
      />

      <Card>
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b border-outline-variant">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search leads..." />
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="px-3 py-1.5 border border-outline-variant rounded text-body-sm bg-white">
            <option value="">All Statuses</option>
            {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
        {isLoading ? (
          <Spinner />
        ) : !data?.data?.length ? (
          <EmptyState icon="person_search" title="No leads found" />
        ) : (
          <>
            <DataTable columns={columns} data={data.data} />
            <Pagination page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} onPage={setPage} />
          </>
        )}
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New Lead">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="First Name" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
            <Input label="Last Name" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          </div>
          <Input label="Company" required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Industry" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
            <Input label="Position" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} />
          </div>
          {error && <p className="text-body-sm text-error">{error}</p>}
          <div className="flex justify-end space-x-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Create Lead</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!convertLead} onClose={() => setConvertLead(null)} title={`Convert Lead: ${convertLead?.firstName} ${convertLead?.lastName}`}>
        <p className="text-body-sm text-on-surface-variant mb-4">
          Converting will create a Customer, a Contact, and an Opportunity in one transaction.
        </p>
        <form onSubmit={handleConvert} className="space-y-4">
          <Input label="Customer Name" required value={convertForm.customerName} onChange={(e) => setConvertForm({ ...convertForm, customerName: e.target.value })} />
          <Input label="Opportunity Name" required value={convertForm.opportunityName} onChange={(e) => setConvertForm({ ...convertForm, opportunityName: e.target.value })} />
          <Input label="Opportunity Amount (IDR)" type="number" min={0} value={convertForm.opportunityAmount} onChange={(e) => setConvertForm({ ...convertForm, opportunityAmount: Number(e.target.value) })} />
          {error && <p className="text-body-sm text-error">{error}</p>}
          <div className="flex justify-end space-x-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setConvertLead(null)}>Cancel</Button>
            <Button type="submit" icon="swap_horiz">Convert</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
