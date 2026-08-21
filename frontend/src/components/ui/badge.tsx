import { cn } from '@/lib/utils';

type Tone = 'primary' | 'success' | 'warning' | 'error' | 'info' | 'neutral' | 'secondary';

const tones: Record<Tone, string> = {
  primary: 'bg-primary/10 text-primary',
  secondary: 'bg-secondary/10 text-secondary',
  success: 'bg-success-bg text-success',
  warning: 'bg-warning-bg text-warning',
  error: 'bg-error/10 text-error',
  info: 'bg-info-bg text-info',
  neutral: 'bg-surface-container-high text-on-surface-variant',
};

export function Badge({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded px-1.5 py-0.5 font-label text-[11px] whitespace-nowrap',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const statusTones: Record<string, Tone> = {
  // leads
  NEW: 'info', CONTACTED: 'neutral', QUALIFIED: 'primary', CONVERTED: 'success', UNQUALIFIED: 'error', COLD: 'neutral', WARM: 'warning', HOT: 'error',
  // opportunities
  PROSPECTING: 'neutral', QUALIFICATION: 'info', NEEDS_ANALYSIS: 'info', PROPOSAL: 'warning', NEGOTIATION: 'warning', WON: 'success', LOST: 'error',
  // quotations
  DRAFT: 'neutral', PENDING_APPROVAL: 'warning', APPROVED: 'primary', SENT: 'info', ACCEPTED: 'success', REJECTED: 'error', CANCELLED: 'neutral', EXPIRED: 'neutral',
  // tickets
  OPEN: 'info', ASSIGNED: 'neutral', IN_PROGRESS: 'warning', WAITING_CUSTOMER: 'neutral', RESOLVED: 'success', CLOSED: 'neutral',
  ON_TRACK: 'success', AT_RISK: 'warning', BREACHED: 'error',
  CRITICAL: 'error', HIGH: 'warning', MEDIUM: 'info', LOW: 'neutral',
  // customers
  INACTIVE: 'neutral',
  // campaigns
  PLANNED: 'neutral', COMPLETED: 'success',
  // activities
  PENDING: 'warning', DONE: 'success',
};

export function StatusBadge({
  status,
  className,
  tone: toneOverride,
}: {
  status: string;
  className?: string;
  tone?: Tone;
}) {
  const tone = toneOverride ?? statusTones[status] ?? 'neutral';
  return (
    <Badge tone={tone} className={className}>
      {status.replace(/_/g, ' ')}
    </Badge>
  );
}
