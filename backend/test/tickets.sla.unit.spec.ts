import { TicketsService } from '@/tickets/tickets.service';
import { SLAStatus } from '@prisma/client';

describe('TicketsService SLA logic (unit)', () => {
  let service: TicketsService;

  beforeEach(() => {
    service = new TicketsService({} as never, {} as never, {} as never);
  });

  describe('calculateSlaDeadline', () => {
    it('maps priorities to their SLA windows', () => {
      const from = new Date('2026-01-01T00:00:00Z');
      expect(service.calculateSlaDeadline('CRITICAL', from).getTime()).toBe(
        from.getTime() + 4 * 3600_000,
      );
      expect(service.calculateSlaDeadline('HIGH', from).getTime()).toBe(
        from.getTime() + 8 * 3600_000,
      );
      expect(service.calculateSlaDeadline('MEDIUM', from).getTime()).toBe(
        from.getTime() + 24 * 3600_000,
      );
      expect(service.calculateSlaDeadline('LOW', from).getTime()).toBe(
        from.getTime() + 72 * 3600_000,
      );
    });
  });

  describe('computeSlaStatus', () => {
    const base = {
      status: 'OPEN',
      priority: 'HIGH' as const,
      createdAt: new Date(Date.now() - 4 * 3600_000),
    };

    it('returns RESOLVED for resolved/closed tickets regardless of deadline', () => {
      expect(
        service.computeSlaStatus({
          ...base,
          status: 'RESOLVED',
          slaDeadline: new Date(Date.now() - 999_999),
        }),
      ).toBe(SLAStatus.RESOLVED);
      expect(
        service.computeSlaStatus({
          ...base,
          status: 'CLOSED',
          slaDeadline: new Date(Date.now() - 999_999),
        }),
      ).toBe(SLAStatus.RESOLVED);
    });

    it('returns BREACHED once past the deadline', () => {
      expect(
        service.computeSlaStatus({
          ...base,
          slaDeadline: new Date(Date.now() - 1000),
        }),
      ).toBe(SLAStatus.BREACHED);
    });

    it('returns AT_RISK past 80% of the window', () => {
      // HIGH = 8h window; created 7h ago -> 87.5% elapsed
      const createdAt = new Date(Date.now() - 7 * 3600_000);
      expect(
        service.computeSlaStatus({
          ...base,
          createdAt,
          slaDeadline: new Date(createdAt.getTime() + 8 * 3600_000),
        }),
      ).toBe(SLAStatus.AT_RISK);
    });

    it('returns ON_TRACK within the window', () => {
      // created 1h ago of an 8h window -> 12.5% elapsed
      expect(
        service.computeSlaStatus({
          ...base,
          createdAt: new Date(Date.now() - 1 * 3600_000),
          slaDeadline: new Date(Date.now() + 7 * 3600_000),
        }),
      ).toBe(SLAStatus.ON_TRACK);
    });

    it('treats a missing deadline as ON_TRACK', () => {
      expect(service.computeSlaStatus({ ...base, slaDeadline: null })).toBe(
        SLAStatus.ON_TRACK,
      );
    });
  });

  describe('generateTicketNumber', () => {
    it('increments the numeric suffix with zero padding', async () => {
      const prismaMock = {
        ticket: { findFirst: jest.fn().mockResolvedValue({ ticketNumber: 'TKT-000041' }) },
      };
      const svc = new TicketsService(prismaMock as never, {} as never, {} as never);
      const n = await (svc as any).generateTicketNumber();
      expect(n).toBe('TKT-000042');
    });

    it('starts at TKT-000001 when no tickets exist', async () => {
      const prismaMock = {
        ticket: { findFirst: jest.fn().mockResolvedValue(null) },
      };
      const svc = new TicketsService(prismaMock as never, {} as never, {} as never);
      const n = await (svc as any).generateTicketNumber();
      expect(n).toBe('TKT-000001');
    });
  });
});
