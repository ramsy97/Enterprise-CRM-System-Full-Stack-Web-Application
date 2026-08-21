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
import { Input, Select } from '@/components/ui/input';
import { formatDate } from '@/lib/utils';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  isActive: boolean;
  lastLoginAt?: string;
  role?: { name: string };
  department?: { name: string };
}

export default function UsersPage() {
  const qc = useQueryClient();
  const me = useAuthStore((s) => s.user);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ email: '', firstName: '', lastName: '', phone: '', password: '', roleId: '', departmentId: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['users', page, search],
    queryFn: async () => (await api.get('/users', { params: { page, limit: 15, search: search || undefined } })).data,
  });

  const { data: roles } = useQuery({
    queryKey: ['roles'],
    queryFn: async () => (await api.get('/roles')).data,
    enabled: createOpen,
  });

  const { data: departments } = useQuery({
    queryKey: ['departments'],
    queryFn: async () => (await api.get('/departments')).data,
    enabled: createOpen,
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/users', form);
      setCreateOpen(false);
      setForm({ email: '', firstName: '', lastName: '', phone: '', password: '', roleId: '', departmentId: '' });
      qc.invalidateQueries({ queryKey: ['users'] });
    } catch (err) {
      setError(getApiError(err));
    }
  }

  async function toggleActive(u: User) {
    try {
      await api.patch(`/users/${u.id}`, { isActive: !u.isActive });
      qc.invalidateQueries({ queryKey: ['users'] });
    } catch (err) {
      alert(getApiError(err));
    }
  }

  const columns: Column<User>[] = [
    {
      key: 'name',
      header: 'User',
      render: (u) => (
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-full bg-primary/10 text-primary text-caption font-semibold flex items-center justify-center shrink-0">
            {u.firstName[0]}{u.lastName?.[0] ?? ''}
          </span>
          <div>
            <p className="font-medium">{u.firstName} {u.lastName}</p>
            <p className="text-caption text-on-surface-variant">{u.email}</p>
          </div>
        </div>
      ),
    },
    { key: 'role', header: 'Role', render: (u) => <StatusBadge status={u.role?.name ?? '-'} tone="primary" /> },
    { key: 'department', header: 'Department', render: (u) => u.department?.name.replace(/_/g, ' ') ?? '-' },
    { key: 'lastLoginAt', header: 'Last Login', render: (u) => formatDate(u.lastLoginAt) },
    { key: 'isActive', header: 'Status', render: (u) => <StatusBadge status={u.isActive ? 'ACTIVE' : 'INACTIVE'} /> },
    {
      key: 'actions',
      header: '',
      render: (u) =>
        u.id !== me?.id ? (
          <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); toggleActive(u); }}>
            {u.isActive ? 'Deactivate' : 'Activate'}
          </Button>
        ) : (
          <span className="text-caption text-outline">You</span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="User Management"
        subtitle="Manage system users and their access."
        actions={<Button icon="add" onClick={() => setCreateOpen(true)}>New User</Button>}
      />
      <Card>
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b border-outline-variant">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search users..." />
        </div>
        {isLoading ? (
          <Spinner />
        ) : !data?.data?.length ? (
          <EmptyState icon="manage_accounts" title="No users found" />
        ) : (
          <>
            <DataTable columns={columns} data={data.data} />
            <Pagination page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} onPage={setPage} />
          </>
        )}
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New User">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="First Name" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
            <Input label="Last Name" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          </div>
          <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input label="Temporary Password" type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Role"
              required
              options={[{ value: '', label: 'Select role...' }, ...(Array.isArray(roles) ? roles : roles?.data ?? []).map((r: any) => ({ value: r.id, label: r.name.replace(/_/g, ' ') }))]}
              value={form.roleId}
              onChange={(e) => setForm({ ...form, roleId: e.target.value })}
            />
            <Select
              label="Department"
              options={[{ value: '', label: 'Select department...' }, ...(Array.isArray(departments) ? departments : departments?.data ?? []).map((d: any) => ({ value: d.id, label: d.name.replace(/_/g, ' ') }))]}
              value={form.departmentId}
              onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
            />
          </div>
          {error && <p className="text-body-sm text-error">{error}</p>}
          <div className="flex justify-end space-x-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Create User</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
