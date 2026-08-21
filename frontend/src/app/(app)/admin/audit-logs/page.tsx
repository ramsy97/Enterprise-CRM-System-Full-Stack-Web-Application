'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, PageHeader, Spinner, EmptyState } from '@/components/ui/card';
import { DataTable, Pagination, SearchInput, type Column } from '@/components/ui/data-table';
import { StatusBadge } from '@/components/ui/badge';
import { formatDateTime } from '@/lib/utils';

interface AuditLog {
  id: string;
  action: string;
  module: string;
  recordLabel?: string;
  ipAddress?: string;
  createdAt: string;
  user?: { firstName: string; lastName: string; email: string };
}

const ACTION_TONES: Record<string, 'success' | 'warning' | 'error' | 'info' | 'neutral'> = {
  CREATE: 'success',
  UPDATE: 'info',
  DELETE: 'error',
  LOGIN: 'neutral',
  LOGOUT: 'neutral',
  STATUS_CHANGE: 'warning',
  APPROVE: 'success',
  REJECT: 'error',
  ASSIGN: 'info',
};

export default function AuditLogsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [module, setModule] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs', page, search, module],
    queryFn: async () =>
      (await api.get('/audit-logs', { params: { page, limit: 20, search: search || undefined, module: module || undefined } })).data,
  });

  const columns: Column<AuditLog>[] = [
    { key: 'createdAt', header: 'Time', sortable: true, render: (l) => <span className="text-caption">{formatDateTime(l.createdAt)}</span> },
    {
      key: 'user',
      header: 'User',
      render: (l) => (l.user ? `${l.user.firstName} ${l.user.lastName}` : 'System'),
    },
    { key: 'action', header: 'Action', render: (l) => <StatusBadge status={l.action} tone={ACTION_TONES[l.action] ?? 'neutral'} /> },
    { key: 'module', header: 'Module', render: (l) => l.module },
    { key: 'recordLabel', header: 'Record', render: (l) => l.recordLabel ?? '-' },
    { key: 'ipAddress', header: 'IP', render: (l) => <span className="tnum text-caption">{l.ipAddress ?? '-'}</span> },
  ];

  return (
    <div>
      <PageHeader
        title="Audit Logs"
        subtitle="Immutable trail of all significant actions in the system."
      />
      <Card>
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b border-outline-variant">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search logs..." />
          <select value={module} onChange={(e) => { setModule(e.target.value); setPage(1); }} className="px-3 py-1.5 border border-outline-variant rounded text-body-sm bg-white">
            <option value="">All Modules</option>
            {['auth', 'users', 'customers', 'leads', 'opportunities', 'quotations', 'tickets'].map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
        {isLoading ? (
          <Spinner />
        ) : !data?.data?.length ? (
          <EmptyState icon="history" title="No audit logs found" />
        ) : (
          <>
            <DataTable columns={columns} data={data.data} />
            <Pagination page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} onPage={setPage} />
          </>
        )}
      </Card>
    </div>
  );
}
