'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, getApiError } from '@/lib/api';
import { Card, PageHeader, Spinner, EmptyState } from '@/components/ui/card';
import { DataTable, Pagination, SearchInput, type Column } from '@/components/ui/data-table';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Input, Select, Textarea } from '@/components/ui/input';
import { formatIDRFull, formatDate } from '@/lib/utils';

interface Customer {
  id: string;
  customerCode: string;
  companyName: string;
  customerType: string;
  industry?: string;
  city?: string;
  phone?: string;
  email?: string;
  status: string;
  revenue?: number;
}

const CUSTOMER_TYPES = ['ENTERPRISE', 'SMB', 'STARTUP', 'GOVERNMENT'].map((v) => ({ value: v, label: v.replace('_', ' ') }));
const STATUSES = ['ACTIVE', 'PROSPECT', 'INACTIVE'].map((v) => ({ value: v, label: v }));

export default function CustomersPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ companyName: '', customerType: 'ENTERPRISE', industry: '', city: '', phone: '', email: '', address: '', notes: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['customers', page, search, status],
    queryFn: async () =>
      (await api.get('/customers', { params: { page, limit: 15, search: search || undefined, status: status || undefined } })).data,
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/customers', form);
      setModalOpen(false);
      setForm({ companyName: '', customerType: 'ENTERPRISE', industry: '', city: '', phone: '', email: '', address: '', notes: '' });
      qc.invalidateQueries({ queryKey: ['customers'] });
    } catch (err) {
      setError(getApiError(err));
    }
  }

  const columns: Column<Customer>[] = [
    {
      key: 'companyName',
      header: 'Company',
      sortable: true,
      render: (c) => (
        <div>
          <Link href={`/customers/${c.id}`} className="font-medium text-primary hover:underline">
            {c.companyName}
          </Link>
          <p className="text-caption text-on-surface-variant">{c.customerCode}</p>
        </div>
      ),
    },
    { key: 'customerType', header: 'Type', render: (c) => <StatusBadge status={c.customerType} /> },
    { key: 'industry', header: 'Industry', render: (c) => c.industry ?? '-' },
    { key: 'city', header: 'City', render: (c) => c.city ?? '-' },
    { key: 'phone', header: 'Phone', render: (c) => <span className="tnum">{c.phone ?? '-'}</span> },
    { key: 'revenue', header: 'Revenue', render: (c) => <span className="tnum">{formatIDRFull(c.revenue)}</span> },
    { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
  ];

  return (
    <div>
      <PageHeader
        title="Customers"
        subtitle="Manage customer accounts and relationships."
        actions={
          <Button icon="add" onClick={() => setModalOpen(true)}>
            New Customer
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b border-outline-variant">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search companies..." />
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="px-3 py-1.5 border border-outline-variant rounded text-body-sm bg-white"
          >
            <option value="">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>

        {isLoading ? (
          <Spinner />
        ) : !data?.data?.length ? (
          <EmptyState icon="business" title="No customers found" description="Create your first customer account to get started." />
        ) : (
          <>
            <DataTable columns={columns} data={data.data} />
            <Pagination page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} onPage={setPage} />
          </>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Customer">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Company Name" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} required />
          <div className="grid grid-cols-2 gap-4">
            <Select label="Type" options={CUSTOMER_TYPES} value={form.customerType} onChange={(e) => setForm({ ...form, customerType: e.target.value })} />
            <Input label="Industry" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <Textarea label="Address" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          {error && <p className="text-body-sm text-error">{error}</p>}
          <div className="flex justify-end space-x-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Create Customer</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
