'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { api } from '@/lib/api';
import { Card, PageHeader, Spinner } from '@/components/ui/card';
import { formatIDR } from '@/lib/utils';

const TABS = ['sales', 'customers', 'leads', 'marketing', 'support'] as const;
type Tab = (typeof TABS)[number];

const PIE_COLORS = ['#3525cd', '#6b38d4', '#8455ef', '#a44100', '#15803d', '#b45309'];

export default function ReportsPage() {
  const [tab, setTab] = useState<Tab>('sales');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['reports', tab, startDate, endDate],
    queryFn: async () =>
      (
        await api.get(`/reports/${tab}`, {
          params: { startDate: startDate || undefined, endDate: endDate || undefined },
        })
      ).data,
  });

  return (
    <div>
      <PageHeader
        title="Reports & Analytics"
        subtitle="Business intelligence across all modules."
        actions={
          <div className="flex gap-2 items-end">
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-3 py-1.5 border border-outline-variant rounded text-body-sm bg-white" />
            <span className="text-on-surface-variant text-body-sm self-center">to</span>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="px-3 py-1.5 border border-outline-variant rounded text-body-sm bg-white" />
          </div>
        }
      />

      <div className="flex space-x-1 mb-6 border-b border-outline-variant">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-label uppercase tracking-wider transition-colors border-b-2 -mb-px ${
              tab === t ? 'text-primary border-primary font-semibold' : 'text-on-surface-variant border-transparent hover:text-on-surface'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {isError ? (
        <div className="p-6 rounded border border-error/30 bg-error/5 text-error text-body">
          Gagal memuat laporan. Coba muat ulang halaman.
        </div>
      ) : isLoading || !data ? (
        <Spinner />
      ) : (
        <div className="space-y-gutter">
          {/* Summary cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {data.summary &&
              Object.entries(data.summary).map(([key, value]) => (
                <div key={key} className="bg-white rounded-lg border border-outline-variant p-4">
                  <p className="font-label text-label text-on-surface-variant uppercase tracking-wider">{key.replace(/([A-Z])/g, ' $1')}</p>
                  <p className="text-section-header font-semibold mt-1 tnum">
                    {typeof value === 'number' && key.toLowerCase().includes('revenue')
                      ? formatIDR(value)
                      : typeof value === 'number'
                        ? value.toLocaleString('id-ID')
                        : String(value)}
                  </p>
                </div>
              ))}
          </div>

          {/* Sales: monthly revenue + by stage */}
          {tab === 'sales' && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-gutter">
              <Card title="Monthly Won Revenue" className="xl:col-span-2 p-4 pt-2">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={(data.monthlyRevenue ?? []).slice().reverse()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5eeff" vertical={false} />
                    <XAxis dataKey="month" tickFormatter={(v) => new Date(v).toLocaleDateString('id-ID', { month: 'short' })} tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1_000_000).toFixed(0)}M`} />
                    <Tooltip formatter={(v) => formatIDR(Number(v))} labelFormatter={(v) => new Date(v).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })} />
                    <Bar dataKey="revenue" fill="#3525cd" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </Card>
              <Card title="Pipeline by Stage" className="p-4 pt-2">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie data={data.byStage ?? []} dataKey="_sum.amount" nameKey="stage" innerRadius={60} outerRadius={100} paddingAngle={2}>
                      {(data.byStage ?? []).map((_: any, i: number) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatIDR(Number(v))} />
                    <Legend formatter={(v) => <span style={{ fontSize: 11 }}>{String(v).replace(/_/g, ' ')}</span>} />
                  </PieChart>
                </ResponsiveContainer>
              </Card>
            </div>
          )}

          {/* Customers */}
          {tab === 'customers' && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-gutter">
              <Card title="By Industry" className="xl:col-span-2 p-4 pt-2">
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={data.byIndustry ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5eeff" vertical={false} />
                    <XAxis dataKey="industry" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="_count.id" name="Customers" fill="#6b38d4" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </Card>
              <Card title="By Type" className="p-4 pt-2">
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie data={data.byType ?? []} dataKey="_count.id" nameKey="customerType" innerRadius={60} outerRadius={100} paddingAngle={2}>
                      {(data.byType ?? []).map((_: any, i: number) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend formatter={(v) => <span style={{ fontSize: 11 }}>{String(v).replace(/_/g, ' ')}</span>} />
                  </PieChart>
                </ResponsiveContainer>
              </Card>
            </div>
          )}

          {/* Leads */}
          {tab === 'leads' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter">
              <Card title="Leads by Status" className="p-4 pt-2">
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={data.byStatus ?? []} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5eeff" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="status" width={110} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="_count.id" name="Leads" fill="#3525cd" radius={[0, 4, 4, 0]} maxBarSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              </Card>
              <Card title="Leads by Source" className="p-4 pt-2">
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={data.bySource ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5eeff" vertical={false} />
                    <XAxis dataKey="source" tick={{ fontSize: 10 }} angle={-30} textAnchor="end" height={60} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="_count.id" name="Leads" fill="#8455ef" radius={[4, 4, 0, 0]} maxBarSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </Card>
            </div>
          )}

          {/* Marketing */}
          {tab === 'marketing' && (
            <Card title="Campaign ROI (Revenue vs Budget)">
              <DataTableish rows={data.campaignPerformance ?? []} />
            </Card>
          )}

          {/* Support */}
          {tab === 'support' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter">
              <Card title="Tickets by Status" className="p-4 pt-2">
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie data={data.byStatus ?? []} dataKey="_count.id" nameKey="status" innerRadius={60} outerRadius={100} paddingAngle={2}>
                      {(data.byStatus ?? []).map((_: any, i: number) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend formatter={(v) => <span style={{ fontSize: 11 }}>{String(v).replace(/_/g, ' ')}</span>} />
                  </PieChart>
                </ResponsiveContainer>
              </Card>
              <Card title="SLA Compliance" className="p-4 pt-2">
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie data={data.bySlaStatus ?? []} dataKey="_count.id" nameKey="slaStatus" innerRadius={60} outerRadius={100} paddingAngle={2}>
                      {(data.bySlaStatus ?? []).map((_: any, i: number) => (
                        <Cell key={i} fill={['#15803d', '#b45309', '#ba1a1a', '#777587'][i % 4]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend formatter={(v) => <span style={{ fontSize: 11 }}>{String(v).replace(/_/g, ' ')}</span>} />
                  </PieChart>
                </ResponsiveContainer>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function DataTableish({ rows }: { rows: any[] }) {
  if (!rows.length) return <p className="p-4 text-body-sm text-on-surface-variant">No campaign data.</p>;
  return (
    <table className="w-full">
      <thead>
        <tr className="border-b border-outline-variant bg-surface-container-low/50">
          {['Campaign', 'Type', 'Budget', 'Leads', 'Status'].map((h) => (
            <th key={h} className="px-4 py-2.5 text-left font-semibold text-[12px] uppercase tracking-wider text-on-surface-variant">{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r: any, i: number) => (
          <tr key={i} className="border-b border-outline-variant/60 last:border-0">
            <td className="px-4 py-2.5 text-body-sm font-medium">{r.name}</td>
            <td className="px-4 py-2.5 text-body-sm">{String(r.type ?? '').replace(/_/g, ' ')}</td>
            <td className="px-4 py-2.5 text-body-sm tnum">{formatIDR(r.budget)}</td>
            <td className="px-4 py-2.5 text-body-sm tnum">{r.leads ?? r._count?.leads ?? '-'}</td>
            <td className="px-4 py-2.5 text-body-sm">{String(r.status ?? '').replace(/_/g, ' ')}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
