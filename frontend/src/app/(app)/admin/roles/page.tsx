'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, PageHeader, Spinner } from '@/components/ui/card';

const ALL_MODULES = [
  'dashboard', 'customers', 'contacts', 'leads', 'opportunities', 'quotations',
  'products', 'activities', 'campaigns', 'tickets', 'reports', 'users',
  'roles', 'departments', 'audit-logs', 'lead-sources',
];
const ACTIONS = ['VIEW', 'CREATE', 'UPDATE', 'DELETE', 'APPROVE', 'EXPORT', 'ASSIGN'];

export default function RolesPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['roles'],
    queryFn: async () => (await api.get('/roles')).data,
  });

  if (isLoading) return <Spinner />;

  const roles = Array.isArray(data) ? data : data?.data ?? [];

  return (
    <div>
      <PageHeader
        title="Roles & Access Control"
        subtitle="Permission matrix per role. Permissions follow module:action format."
      />
      <div className="space-y-gutter">
        {roles.map((role: any) => {
          const permSet = new Set<string>(
            (role.permissions ?? []).map((p: any) => `${p.module}:${p.action}`),
          );
          return (
            <Card key={role.id} title={role.name.replace(/_/g, ' ')}>
              <div className="p-4 overflow-x-auto">
                <table className="w-full min-w-[720px]">
                  <thead>
                    <tr>
                      <th className="text-left font-semibold text-[11px] uppercase tracking-wider text-on-surface-variant pb-2 pr-4">Module</th>
                      {ACTIONS.map((a) => (
                        <th key={a} className="font-semibold text-[11px] uppercase tracking-wider text-on-surface-variant pb-2 px-2">{a}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ALL_MODULES.map((module) => (
                      <tr key={module} className="border-t border-outline-variant/40">
                        <td className="py-1.5 pr-4 text-body-sm font-medium">{module}</td>
                        {ACTIONS.map((action) => {
                          const has = permSet.has(`${module}:${action}`);
                          return (
                            <td key={action} className="py-1.5 px-2 text-center">
                              <span
                                className={`inline-block w-2 h-2 rounded-full ${has ? 'bg-success' : 'bg-outline-variant/40'}`}
                                title={`${module}:${action}`}
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
