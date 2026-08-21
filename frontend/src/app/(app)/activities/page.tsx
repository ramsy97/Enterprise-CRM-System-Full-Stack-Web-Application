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
import { formatDate } from '@/lib/utils';

interface Activity {
  id: string;
  type: string;
  subject: string;
  description?: string;
  status: string;
  priority: string;
  dueDate?: string;
  completedAt?: string;
  customer?: { companyName: string };
  assignedTo?: { firstName: string; lastName: string };
}

const TYPES = ['CALL', 'MEETING', 'EMAIL', 'TASK', 'FOLLOW_UP', 'NOTE'].map((v) => ({ value: v, label: v.replace(/_/g, ' ') }));

const TYPE_ICONS: Record<string, string> = {
  CALL: 'call',
  MEETING: 'groups',
  EMAIL: 'mail',
  TASK: 'check_circle',
  FOLLOW_UP: 'update',
  NOTE: 'sticky_note_2',
};

export default function ActivitiesPage() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ type: 'CALL', subject: '', description: '', priority: 'MEDIUM', dueDate: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['activities', page, search, type],
    queryFn: async () =>
      (await api.get('/activities', { params: { page, limit: 15, search: search || undefined, type: type || undefined } })).data,
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/activities', {
        ...form,
        assignedToId: user?.id,
        dueDate: form.dueDate || undefined,
      });
      setCreateOpen(false);
      setForm({ type: 'CALL', subject: '', description: '', priority: 'MEDIUM', dueDate: '' });
      qc.invalidateQueries({ queryKey: ['activities'] });
    } catch (err) {
      setError(getApiError(err));
    }
  }

  async function completeActivity(a: Activity) {
    try {
      await api.patch(`/activities/${a.id}`, { status: 'COMPLETED', completedAt: new Date().toISOString() });
      qc.invalidateQueries({ queryKey: ['activities'] });
    } catch (err) {
      alert(getApiError(err));
    }
  }

  const columns: Column<Activity>[] = [
    {
      key: 'subject',
      header: 'Activity',
      render: (a) => (
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined" style={{ fontSize: 15 }}>{TYPE_ICONS[a.type] ?? 'event'}</span>
          </span>
          <div className="min-w-0">
            <p className="font-medium truncate max-w-[260px]">{a.subject}</p>
            <p className="text-caption text-on-surface-variant">{a.type.replace(/_/g, ' ')} · {a.customer?.companyName ?? '-'}</p>
          </div>
        </div>
      ),
    },
    { key: 'assignedTo', header: 'Assigned To', render: (a) => (a.assignedTo ? `${a.assignedTo.firstName} ${a.assignedTo.lastName}` : '-') },
    { key: 'priority', header: 'Priority', render: (a) => <StatusBadge status={a.priority} /> },
    { key: 'dueDate', header: 'Due', sortable: true, render: (a) => formatDate(a.dueDate) },
    { key: 'status', header: 'Status', render: (a) => <StatusBadge status={a.status} /> },
    {
      key: 'actions',
      header: '',
      render: (a) =>
        a.status !== 'COMPLETED' ? (
          <Button size="sm" variant="ghost" icon="check" onClick={(e) => { e.stopPropagation(); completeActivity(a); }}>
            Complete
          </Button>
        ) : null,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Activities"
        subtitle="Calls, meetings, emails and tasks across all records."
        actions={<Button icon="add" onClick={() => setCreateOpen(true)}>New Activity</Button>}
      />
      <Card>
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b border-outline-variant">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search activities..." />
          <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className="px-3 py-1.5 border border-outline-variant rounded text-body-sm bg-white">
            <option value="">All Types</option>
            {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
        {isLoading ? (
          <Spinner />
        ) : !data?.data?.length ? (
          <EmptyState icon="event_note" title="No activities found" />
        ) : (
          <>
            <DataTable columns={columns} data={data.data} />
            <Pagination page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} onPage={setPage} />
          </>
        )}
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New Activity">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Select label="Type" options={TYPES} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} />
            <Select label="Priority" options={['LOW', 'MEDIUM', 'HIGH'].map((v) => ({ value: v, label: v }))} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} />
          </div>
          <Input label="Subject" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          <Textarea label="Description" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <Input label="Due Date" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          {error && <p className="text-body-sm text-error">{error}</p>}
          <div className="flex justify-end space-x-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Create Activity</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
