'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, getApiError } from '@/lib/api';
import { Card, PageHeader, Spinner, EmptyState } from '@/components/ui/card';
import { DataTable, Pagination, SearchInput, type Column } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Input, Select } from '@/components/ui/input';

interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  position?: string;
  email: string;
  phone?: string;
  isPrimary: boolean;
  customer?: { companyName: string };
}

export default function ContactsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ firstName: '', lastName: '', position: '', email: '', phone: '', customerId: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['contacts', page, search],
    queryFn: async () => (await api.get('/contacts', { params: { page, limit: 15, search: search || undefined } })).data,
  });

  const { data: customers } = useQuery({
    queryKey: ['customers', 'all'],
    queryFn: async () => (await api.get('/customers?limit=100')).data,
    enabled: createOpen,
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/contacts', form);
      setCreateOpen(false);
      setForm({ firstName: '', lastName: '', position: '', email: '', phone: '', customerId: '' });
      qc.invalidateQueries({ queryKey: ['contacts'] });
    } catch (err) {
      setError(getApiError(err));
    }
  }

  const columns: Column<Contact>[] = [
    {
      key: 'name',
      header: 'Contact',
      render: (c) => (
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-full bg-primary/10 text-primary text-caption font-semibold flex items-center justify-center shrink-0">
            {c.firstName[0]}{c.lastName?.[0] ?? ''}
          </span>
          <div>
            <p className="font-medium">{c.firstName} {c.lastName}</p>
            <p className="text-caption text-on-surface-variant">{c.position ?? '-'}</p>
          </div>
        </div>
      ),
    },
    { key: 'customer', header: 'Company', render: (c) => c.customer?.companyName ?? '-' },
    { key: 'email', header: 'Email', render: (c) => c.email },
    { key: 'phone', header: 'Phone', render: (c) => <span className="tnum">{c.phone ?? '-'}</span> },
    { key: 'isPrimary', header: '', render: (c) => (c.isPrimary ? <span className="text-[10px] font-semibold uppercase text-primary">Primary</span> : null) },
  ];

  return (
    <div>
      <PageHeader
        title="Contacts"
        subtitle="People associated with customer accounts."
        actions={<Button icon="add" onClick={() => setCreateOpen(true)}>New Contact</Button>}
      />
      <Card>
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b border-outline-variant">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search contacts..." />
        </div>
        {isLoading ? (
          <Spinner />
        ) : !data?.data?.length ? (
          <EmptyState icon="contacts" title="No contacts found" />
        ) : (
          <>
            <DataTable columns={columns} data={data.data} />
            <Pagination page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} onPage={setPage} />
          </>
        )}
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New Contact">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="First Name" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
            <Input label="Last Name" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          </div>
          <Select
            label="Customer"
            required
            options={[{ value: '', label: 'Select customer...' }, ...(customers?.data ?? []).map((c: any) => ({ value: c.id, label: c.companyName }))]}
            value={form.customerId}
            onChange={(e) => setForm({ ...form, customerId: e.target.value })}
          />
          <Input label="Position" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          {error && <p className="text-body-sm text-error">{error}</p>}
          <div className="flex justify-end space-x-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Create Contact</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
