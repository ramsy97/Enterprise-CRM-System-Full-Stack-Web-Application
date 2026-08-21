'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, PageHeader, Spinner, EmptyState } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/utils';
import { Icon } from '@/components/ui/icon';

const TYPE_ICONS: Record<string, string> = {
  LEAD_ASSIGNMENT: 'person_search',
  QUOTATION_APPROVAL: 'approval',
  QUOTATION_REJECTION: 'cancel',
  TICKET_ASSIGNMENT: 'support_agent',
  TICKET_RESOLUTION: 'verified',
  SLA_WARNING: 'schedule',
  SLA_BREACH: 'warning',
  FOLLOW_UP_DUE: 'update',
};

export default function NotificationsPage() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications?limit=50')).data,
  });

  async function markRead(id: string) {
    await api.patch(`/notifications/${id}/read`);
    qc.invalidateQueries({ queryKey: ['notifications'] });
  }

  async function markAllRead() {
    await api.patch('/notifications/read-all');
    qc.invalidateQueries({ queryKey: ['notifications'] });
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle="Assignments, approvals and SLA alerts."
        actions={
          <Button variant="secondary" icon="done_all" onClick={markAllRead}>
            Mark All Read
          </Button>
        }
      />
      <Card>
        {isLoading ? (
          <Spinner />
        ) : !data?.data?.length ? (
          <EmptyState icon="notifications_off" title="No notifications" description="You're all caught up." />
        ) : (
          <div className="divide-y divide-outline-variant/60">
            {data.data.map((n: any) => (
              <div
                key={n.id}
                className={`flex items-start gap-3 px-4 py-3 ${!n.isRead ? 'bg-primary/[0.03]' : ''}`}
              >
                <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${n.isRead ? 'bg-surface-container-high text-on-surface-variant' : 'bg-primary/10 text-primary'}`}>
                  <Icon name={TYPE_ICONS[n.type] ?? 'notifications'} size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-body-sm ${!n.isRead ? 'font-semibold' : 'font-medium'}`}>{n.title}</p>
                  <p className="text-body-sm text-on-surface-variant">{n.message}</p>
                  <p className="text-[10px] text-outline mt-0.5">{formatDateTime(n.createdAt)}</p>
                </div>
                {!n.isRead && (
                  <Button size="sm" variant="ghost" onClick={() => markRead(n.id)}>
                    Mark read
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
