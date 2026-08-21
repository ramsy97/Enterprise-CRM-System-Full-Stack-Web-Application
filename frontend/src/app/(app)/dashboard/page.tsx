'use client';

import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '@/lib/api';
import { formatIDR, formatDate } from '@/lib/utils';
import { Card, PageHeader, Spinner, EmptyState } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';

interface KpiCardProps {
  label: string;
  value: string;
  icon: string;
  color: 'primary' | 'secondary' | 'tertiary' | 'error';
  trend?: string;
  progress?: number;
}

function KpiCard({ label, value, icon, color, trend, progress }: KpiCardProps) {
  const colors = {
    primary: 'text-primary bg-primary/5',
    secondary: 'text-secondary bg-secondary/5',
    tertiary: 'text-tertiary bg-tertiary/5',
    error: 'text-error bg-error/5',
  };
  return (
    <div className="bg-white rounded-lg border border-outline-variant p-4 flex flex-col justify-between relative overflow-hidden group">
      <div className={`absolute -right-4 -top-4 w-16 h-16 rounded-full ${colors[color]} group-hover:scale-150 transition-transform duration-500`} />
      <div>
        <div className="flex justify-between items-start mb-2">
          <span className="font-label text-label text-on-surface-variant uppercase tracking-wider">{label}</span>
          <Icon name={icon} size={18} className={colors[color].split(' ')[0]} />
        </div>
        <div className="text-section-header font-semibold text-on-surface tnum">{value}</div>
      </div>
      <div className="mt-3">
        {trend && (
          <span className="bg-surface-container-highest text-primary font-semibold text-[10px] px-1.5 py-0.5 rounded inline-flex items-center">
            <Icon name="trending_up" size={12} /> {trend}
          </span>
        )}
        {progress !== undefined && (
          <div className="w-full h-1 bg-surface-container-highest rounded-full overflow-hidden">
            <div className="h-full bg-primary" style={{ width: `${Math.min(progress, 100)}%` }} />
          </div>
        )}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => (await api.get('/dashboard')).data,
  });

  const { data: salesReport } = useQuery({
    queryKey: ['reports', 'sales'],
    queryFn: async () => (await api.get('/reports/sales')).data,
    enabled: data?.type === 'management',
  });

  if (isLoading || !data) return <Spinner />;

  const m = data.metrics;

  return (
    <div className="space-y-gutter">
      <PageHeader
        title={
          data.type === 'management'
            ? 'Executive Overview'
            : data.type === 'sales'
              ? 'My Sales Performance'
              : data.type === 'marketing'
                ? 'Marketing Overview'
                : 'Support Dashboard'
        }
        subtitle="Key metrics and performance indicators."
      />

      {/* Management */}
      {data.type === 'management' && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
            <KpiCard label="Total Revenue" value={formatIDR(m.totalRevenue)} icon="account_balance_wallet" color="primary" />
            <KpiCard label="New Customers" value={`${m.newCustomersThisMonth}`} icon="group_add" color="secondary" />
            <KpiCard label="Active Opps" value={`${m.activeOpportunities}`} icon="lightbulb" color="tertiary" />
            <KpiCard label="Conversion Rate" value={`${m.conversionRate}%`} icon="analytics" color="primary" />
            <KpiCard label="Retention" value={`${m.retentionRate}%`} icon="verified_user" color="secondary" progress={m.retentionRate} />
            <KpiCard label="Open Tickets" value={`${m.openTickets}`} icon="confirmation_number" color="error" />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-gutter">
            <Card title="Revenue Won per Month (IDR)" className="xl:col-span-2 p-4 pt-2">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={(salesReport?.monthlyRevenue ?? []).slice().reverse()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5eeff" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tickFormatter={(v) => new Date(v).toLocaleDateString('id-ID', { month: 'short', year: '2-digit' })}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1_000_000).toFixed(0)}M`} />
                  <Tooltip
                    formatter={(v) => [formatIDR(Number(v)), 'Revenue']}
                    labelFormatter={(v) => new Date(v).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
                  />
                  <Bar dataKey="revenue" fill="#3525cd" radius={[4, 4, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </Card>

            <Card title="Top Performers">
              <div className="divide-y divide-outline-variant/60">
                {(data.topPerformers ?? []).map((p: any, i: number) => (
                  <div key={p.user?.id ?? i} className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center space-x-3 min-w-0">
                      <span className="w-7 h-7 rounded-full bg-primary/10 text-primary text-caption font-semibold flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-body-sm font-medium truncate">
                          {p.user?.firstName} {p.user?.lastName}
                        </p>
                        <p className="text-caption text-on-surface-variant">{p.dealsWon} deals won</p>
                      </div>
                    </div>
                    <span className="text-tabular tnum font-medium">{formatIDR(p.totalRevenue)}</span>
                  </div>
                ))}
                {(!data.topPerformers || data.topPerformers.length === 0) && (
                  <EmptyState icon="emoji_events" title="No performance data yet" />
                )}
              </div>
            </Card>
          </div>
        </>
      )}

      {/* Sales */}
      {data.type === 'sales' && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
            <KpiCard label="Total Revenue" value={formatIDR(m.totalRevenue)} icon="payments" color="primary" />
            <KpiCard label="Won This Month" value={`${m.wonDeals}`} icon="emoji_events" color="secondary" />
            <KpiCard label="Monthly Revenue" value={formatIDR(m.monthlyRevenue)} icon="calendar_month" color="tertiary" />
            <KpiCard label="Pipeline Value" value={formatIDR(m.pipelineValue)} icon="stacked_line_chart" color="primary" />
            <KpiCard label="Weighted Pipeline" value={formatIDR(m.weightedPipelineValue)} icon="functions" color="secondary" />
            <KpiCard label="Conversion Rate" value={`${m.conversionRate}%`} icon="analytics" color="tertiary" />
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter">
            <Card title="Upcoming Tasks">
              <div className="divide-y divide-outline-variant/60">
                {(data.upcomingTasks ?? []).map((t: any) => (
                  <div key={t.id} className="flex items-center justify-between px-4 py-2.5">
                    <div className="min-w-0">
                      <p className="text-body-sm font-medium truncate">{t.subject}</p>
                      <p className="text-caption text-on-surface-variant">{t.type.replace(/_/g, ' ')}</p>
                    </div>
                    <span className="text-caption text-on-surface-variant whitespace-nowrap ml-2">
                      due {formatDate(t.dueDate)}
                    </span>
                  </div>
                ))}
                {(!data.upcomingTasks || data.upcomingTasks.length === 0) && (
                  <EmptyState icon="task_alt" title="No upcoming tasks" />
                )}
              </div>
            </Card>
            <Card title="Recent Activities">
              <div className="divide-y divide-outline-variant/60">
                {(data.recentActivities ?? []).map((a: any) => (
                  <div key={a.id} className="flex items-center justify-between px-4 py-2.5">
                    <p className="text-body-sm truncate">{a.subject}</p>
                    <StatusBadge status={a.status} />
                  </div>
                ))}
                {(!data.recentActivities || data.recentActivities.length === 0) && (
                  <EmptyState icon="history" title="No recent activities" />
                )}
              </div>
            </Card>
          </div>
        </>
      )}

      {/* Marketing */}
      {data.type === 'marketing' && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
            <KpiCard label="Total Campaigns" value={`${m.totalCampaigns}`} icon="campaign" color="primary" />
            <KpiCard label="Active Campaigns" value={`${m.activeCampaigns}`} icon="bolt" color="secondary" />
            <KpiCard label="Total Leads" value={`${m.totalLeads}`} icon="person_search" color="tertiary" />
            <KpiCard label="Qualified Leads" value={`${m.qualifiedLeads}`} icon="task_alt" color="primary" />
            <KpiCard label="Converted Leads" value={`${m.convertedLeads}`} icon="swap_horiz" color="secondary" />
            <KpiCard label="Conversion Rate" value={`${m.conversionRate}%`} icon="analytics" color="tertiary" />
          </div>
          <Card title="Active Campaign Performance">
            <div className="divide-y divide-outline-variant/60">
              {(data.campaignStats ?? []).map((c: any) => (
                <div key={c.id} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="text-body-sm font-medium">{c.name}</p>
                    <p className="text-caption text-on-surface-variant">Budget {formatIDR(c.budget)}</p>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={c.status} />
                    <p className="text-caption text-on-surface-variant mt-1">{c._count?.leads ?? 0} leads</p>
                  </div>
                </div>
              ))}
              {(!data.campaignStats || data.campaignStats.length === 0) && (
                <EmptyState icon="campaign" title="No active campaigns" />
              )}
            </div>
          </Card>
        </>
      )}

      {/* Customer Service */}
      {data.type === 'customer_service' && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
            <KpiCard label="Open Tickets" value={`${m.open}`} icon="confirmation_number" color="error" />
            <KpiCard label="In Progress" value={`${m.inProgress}`} icon="pending" color="tertiary" />
            <KpiCard label="Waiting Customer" value={`${m.waitingCustomer}`} icon="hourglass_top" color="secondary" />
            <KpiCard label="Resolved" value={`${m.resolved}`} icon="check_circle" color="primary" />
            <KpiCard label="SLA Breached" value={`${m.breached}`} icon="warning" color="error" />
            <KpiCard label="Avg Resolution" value={`${m.avgResolutionHours}h`} icon="timer" color="primary" />
          </div>
          <Card title="My Assigned Tickets">
            <div className="divide-y divide-outline-variant/60">
              {(data.myAssignedTickets ?? []).map((t: any) => (
                <div key={t.id} className="flex items-center justify-between px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-body-sm font-medium truncate">{t.subject}</p>
                    <p className="text-caption text-on-surface-variant">
                      {t.ticketNumber} · {t.customer?.companyName}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0 ml-2">
                    <StatusBadge status={t.priority} />
                    <StatusBadge status={t.slaStatus} />
                  </div>
                </div>
              ))}
              {(!data.myAssignedTickets || data.myAssignedTickets.length === 0) && (
                <EmptyState icon="support_agent" title="No assigned tickets" />
              )}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
