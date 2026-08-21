import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { AuditService } from '@/common/services/audit.service';
import { NotificationsService } from '@/notifications/notifications.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { CommentTicketDto } from './dto/comment-ticket.dto';
import { QueryTicketDto } from './dto/query-ticket.dto';
import { Prisma, TicketPriority, SLAStatus } from '@prisma/client';

@Injectable()
export class TicketsService {
  /** SLA resolution targets in hours by priority */
  public static readonly SLA_HOURS: Record<TicketPriority, number> = {
    CRITICAL: 4,
    HIGH: 8,
    MEDIUM: 24,
    LOW: 72,
  };

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly notificationsService: NotificationsService,
  ) {}

  private async generateTicketNumber(
    tx?: Prisma.TransactionClient,
  ): Promise<string> {
    const client = tx ?? this.prisma;
    const lastTicket = await client.ticket.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { ticketNumber: true },
    });

    if (!lastTicket) return 'TKT-000001';
    const lastNumber = parseInt(lastTicket.ticketNumber.split('-')[1], 10);
    return `TKT-${String(lastNumber + 1).padStart(6, '0')}`;
  }

  calculateSlaDeadline(priority: TicketPriority, from: Date = new Date()): Date {
    const hours = TicketsService.SLA_HOURS[priority];
    return new Date(from.getTime() + hours * 60 * 60 * 1000);
  }

  /**
   * SLA state machine:
   *  - resolved/closed -> RESOLVED
   *  - past deadline   -> BREACHED
   *  - >80% of window elapsed -> AT_RISK
   *  - otherwise ON_TRACK
   */
  computeSlaStatus(ticket: {
    slaDeadline: Date | null;
    status: string;
    priority: TicketPriority;
    createdAt: Date;
  }): SLAStatus {
    if (ticket.status === 'RESOLVED' || ticket.status === 'CLOSED') {
      return SLAStatus.RESOLVED;
    }
    if (!ticket.slaDeadline) return SLAStatus.ON_TRACK;

    const now = new Date();
    if (now > ticket.slaDeadline) return SLAStatus.BREACHED;

    const totalWindow =
      ticket.slaDeadline.getTime() - new Date(ticket.createdAt).getTime();
    const elapsed = now.getTime() - new Date(ticket.createdAt).getTime();
    if (totalWindow > 0 && elapsed / totalWindow > 0.8) {
      return SLAStatus.AT_RISK;
    }
    return SLAStatus.ON_TRACK;
  }

  async create(userId: string, createTicketDto: CreateTicketDto) {
    const ticketNumber = await this.generateTicketNumber();
    const priority = createTicketDto.priority ?? 'MEDIUM';

    if (!createTicketDto.customerId) {
      throw new BadRequestException('Ticket must be linked to a customer');
    }
    const customer = await this.prisma.customer.findUnique({
      where: { id: createTicketDto.customerId },
    });
    if (!customer || customer.deletedAt) {
      throw new NotFoundException('Customer not found');
    }

    if (createTicketDto.assignedToId) {
      const assignee = await this.prisma.user.findUnique({
        where: { id: createTicketDto.assignedToId },
      });
      if (!assignee || !assignee.isActive) {
        throw new NotFoundException('Assignee user not found or inactive');
      }
    }

    const slaDeadline = this.calculateSlaDeadline(priority);

    const ticket = await this.prisma.ticket.create({
      data: {
        ticketNumber,
        subject: createTicketDto.subject,
        description: createTicketDto.description,
        category: createTicketDto.category,
        priority,
        slaDeadline,
        customerId: createTicketDto.customerId,
        contactId: createTicketDto.contactId,
        assignedToId: createTicketDto.assignedToId,
        status: createTicketDto.assignedToId ? 'ASSIGNED' : 'OPEN',
      },
      include: this.ticketInclude(),
    });

    await this.prisma.timelineItem.create({
      data: {
        type: 'TICKET_CREATED',
        title: `Ticket ${ticket.ticketNumber} created`,
        description: ticket.subject,
        module: 'tickets',
        recordId: ticket.id,
        customerId: ticket.customerId,
        ticketId: ticket.id,
      },
    });

    await this.auditService.log({
      userId,
      action: 'CREATE',
      module: 'tickets',
      recordId: ticket.id,
      recordLabel: ticket.ticketNumber,
      newData: ticket as unknown as object,
    });

    if (ticket.assignedToId && ticket.assignedToId !== userId) {
      await this.notificationsService.notifyTicketAssignment(
        ticket.assignedToId,
        ticket,
      );
    }

    return ticket;
  }

  private ticketInclude() {
    return {
      customer: { select: { id: true, companyName: true, customerCode: true } },
      contact: { select: { id: true, firstName: true, lastName: true } },
      assignedTo: { select: { id: true, firstName: true, lastName: true } },
    } satisfies Prisma.TicketInclude;
  }

  async findAll(queryDto: QueryTicketDto) {
    const {
      page,
      limit,
      search,
      sortBy,
      sortOrder,
      status,
      priority,
      assignedToId,
      customerId,
      slaStatus,
    } = queryDto;
    const skip = (page - 1) * limit;

    const where: Prisma.TicketWhereInput = {};
    if (status) where.status = status as never;
    if (priority) where.priority = priority as never;
    if (slaStatus) where.slaStatus = slaStatus as never;
    if (assignedToId) where.assignedToId = assignedToId;
    if (customerId) where.customerId = customerId;

    if (search) {
      where.OR = [
        { subject: { contains: search, mode: 'insensitive' } },
        { ticketNumber: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const allowedSortFields = [
      'ticketNumber',
      'subject',
      'priority',
      'status',
      'createdAt',
      'updatedAt',
      'slaDeadline',
    ];
    const actualSortBy = allowedSortFields.includes(sortBy)
      ? sortBy
      : 'createdAt';

    const [tickets, total] = await Promise.all([
      this.prisma.ticket.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [actualSortBy]: sortOrder },
        include: {
          ...this.ticketInclude(),
          _count: { select: { comments: true } },
        },
      }),
      this.prisma.ticket.count({ where }),
    ]);

    // Refresh persisted SLA status so filters/dashboards stay accurate
    await this.refreshSlaStatuses(
      tickets.map((t) => ({
        id: t.id,
        ticketNumber: t.ticketNumber,
        assignedToId: t.assignedToId,
        slaDeadline: t.slaDeadline,
        status: t.status,
        priority: t.priority,
        createdAt: t.createdAt,
        slaStatus: t.slaStatus,
      })),
    );

    return {
      data: tickets.map((t) => ({
        ...t,
        slaStatus: this.computeSlaStatus(t),
      })),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  private async refreshSlaStatuses(
    tickets: Array<{
      id: string;
      ticketNumber: string;
      assignedToId?: string | null;
      slaDeadline: Date | null;
      status: string;
      priority: TicketPriority;
      createdAt: Date;
      slaStatus: SLAStatus;
    }>,
  ) {
    for (const t of tickets) {
      const computed = this.computeSlaStatus(t);
      if (computed !== t.slaStatus) {
        await this.prisma.ticket
          .update({ where: { id: t.id }, data: { slaStatus: computed } })
          .catch(() => undefined);
        if (computed === SLAStatus.BREACHED) {
          await this.notificationsService.notifySlaBreach(t);
        } else if (computed === SLAStatus.AT_RISK) {
          await this.notificationsService.notifySlaWarning(t);
        }
      }
    }
  }

  async findOne(id: string) {
    let ticket = await this.prisma.ticket.findUnique({
      where: { id },
      include: {
        ...this.ticketInclude(),
        comments: {
          include: {
            author: { select: { id: true, firstName: true, lastName: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
        activities: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        timelineItems: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!ticket) throw new NotFoundException('Ticket not found');

    const computedSla = this.computeSlaStatus(ticket);
    if (computedSla !== ticket.slaStatus) {
      await this.prisma.ticket
        .update({ where: { id }, data: { slaStatus: computedSla } })
        .catch(() => undefined);
      ticket = { ...ticket, slaStatus: computedSla };
    }

    return ticket;
  }

  async update(id: string, updateTicketDto: UpdateTicketDto, userId: string) {
    const existing = await this.prisma.ticket.findUnique({ where: { id } });

    if (!existing) throw new NotFoundException('Ticket not found');

    if (existing.status === 'CLOSED') {
      throw new BadRequestException('Cannot update a closed ticket');
    }

    const data: Prisma.TicketUpdateInput = {};

    if (updateTicketDto.subject) data.subject = updateTicketDto.subject;
    if (updateTicketDto.description !== undefined)
      data.description = updateTicketDto.description;
    if (updateTicketDto.category !== undefined)
      data.category = updateTicketDto.category;

    if (updateTicketDto.status !== undefined) {
      data.status = updateTicketDto.status;
    }

    if (
      updateTicketDto.priority &&
      updateTicketDto.priority !== existing.priority
    ) {
      data.priority = updateTicketDto.priority;
      data.slaDeadline = this.calculateSlaDeadline(updateTicketDto.priority);
    }

    if (updateTicketDto.assignedToId !== undefined) {
      if (updateTicketDto.assignedToId) {
        const assignee = await this.prisma.user.findUnique({
          where: { id: updateTicketDto.assignedToId },
        });
        if (!assignee || !assignee.isActive) {
          throw new NotFoundException('Assignee user not found or inactive');
        }
        data.assignedTo = { connect: { id: updateTicketDto.assignedToId } };
        // OPEN -> ASSIGNED when an agent is assigned
        if (existing.status === 'OPEN') {
          data.status = 'ASSIGNED';
        }
      } else {
        data.assignedTo = { disconnect: true };
      }
    }

    if (updateTicketDto.customerId !== undefined) {
      data.customer = updateTicketDto.customerId
        ? { connect: { id: updateTicketDto.customerId } }
        : { disconnect: true };
    }

    if (updateTicketDto.contactId !== undefined) {
      data.contact = updateTicketDto.contactId
        ? { connect: { id: updateTicketDto.contactId } }
        : { disconnect: true };
    }

    const updated = await this.prisma.ticket.update({
      where: { id },
      data,
      include: this.ticketInclude(),
    });

    if (
      updateTicketDto.assignedToId &&
      updateTicketDto.assignedToId !== existing.assignedToId
    ) {
      await this.auditService.log({
        userId,
        action: 'ASSIGN',
        module: 'tickets',
        recordId: updated.id,
        recordLabel: updated.ticketNumber,
        oldData: { assignedToId: existing.assignedToId },
        newData: { assignedToId: updated.assignedToId },
      });
      if (updated.assignedToId && updated.assignedToId !== userId) {
        await this.notificationsService.notifyTicketAssignment(
          updated.assignedToId,
          updated,
        );
      }
    } else {
      await this.auditService.log({
        userId,
        action: 'UPDATE',
        module: 'tickets',
        recordId: updated.id,
        recordLabel: updated.ticketNumber,
        oldData: existing as unknown as object,
        newData: updated as unknown as object,
      });
    }

    return updated;
  }

  async resolve(id: string, userId: string, resolution: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });

    if (!ticket) throw new NotFoundException('Ticket not found');

    if (ticket.status === 'RESOLVED' || ticket.status === 'CLOSED') {
      throw new BadRequestException('Ticket is already resolved or closed');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const t = await tx.ticket.update({
        where: { id },
        data: {
          status: 'RESOLVED',
          resolvedAt: new Date(),
          resolution,
          slaStatus: 'RESOLVED',
        },
        include: this.ticketInclude(),
      });

      await tx.timelineItem.create({
        data: {
          type: 'TICKET_RESOLVED',
          title: `Ticket ${ticket.ticketNumber} resolved`,
          description: resolution,
          module: 'tickets',
          recordId: ticket.id,
          customerId: ticket.customerId,
          ticketId: ticket.id,
        },
      });

      return t;
    });

    await this.auditService.log({
      userId,
      action: 'STATUS_CHANGE',
      module: 'tickets',
      recordId: ticket.id,
      recordLabel: ticket.ticketNumber,
      oldData: { status: ticket.status },
      newData: { status: 'RESOLVED' },
    });

    if (ticket.assignedToId && ticket.assignedToId !== userId) {
      await this.notificationsService.notifyTicketResolution(
        ticket.assignedToId,
        ticket,
      );
    }

    return updated;
  }

  async close(id: string, userId: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });

    if (!ticket) throw new NotFoundException('Ticket not found');

    if (ticket.status !== 'RESOLVED') {
      throw new BadRequestException('Only resolved tickets can be closed');
    }

    const updated = await this.prisma.ticket.update({
      where: { id },
      data: { status: 'CLOSED', closedAt: new Date() },
      include: this.ticketInclude(),
    });

    await this.auditService.log({
      userId,
      action: 'STATUS_CHANGE',
      module: 'tickets',
      recordId: ticket.id,
      recordLabel: ticket.ticketNumber,
      oldData: { status: ticket.status },
      newData: { status: 'CLOSED' },
    });

    return updated;
  }

  async addComment(id: string, userId: string, commentTicketDto: CommentTicketDto) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });

    if (!ticket) throw new NotFoundException('Ticket not found');

    return this.prisma.ticketComment.create({
      data: {
        ticketId: id,
        content: commentTicketDto.content,
        isInternal: commentTicketDto.isInternal ?? false,
        authorId: userId,
      },
      include: {
        author: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  async getStats() {
    const [open, assigned, inProgress, waitingCustomer, resolved, closed] =
      await Promise.all([
        this.prisma.ticket.count({ where: { status: 'OPEN' } }),
        this.prisma.ticket.count({ where: { status: 'ASSIGNED' } }),
        this.prisma.ticket.count({ where: { status: 'IN_PROGRESS' } }),
        this.prisma.ticket.count({ where: { status: 'WAITING_CUSTOMER' } }),
        this.prisma.ticket.count({ where: { status: 'RESOLVED' } }),
        this.prisma.ticket.count({ where: { status: 'CLOSED' } }),
      ]);

    const breached = await this.prisma.ticket.count({
      where: {
        slaStatus: 'BREACHED',
        status: { notIn: ['RESOLVED', 'CLOSED'] },
      },
    });

    const atRisk = await this.prisma.ticket.count({
      where: {
        slaStatus: 'AT_RISK',
        status: { notIn: ['RESOLVED', 'CLOSED'] },
      },
    });

    const resolvedTickets = await this.prisma.ticket.findMany({
      where: { resolvedAt: { not: null } },
      select: { createdAt: true, resolvedAt: true },
    });

    const avgResolutionTime =
      resolvedTickets.length > 0
        ? resolvedTickets.reduce((sum, t) => {
            const diff =
              new Date(t.resolvedAt!).getTime() -
              new Date(t.createdAt).getTime();
            return sum + diff;
          }, 0) /
          resolvedTickets.length /
          (1000 * 60 * 60)
        : 0;

    return {
      open,
      assigned,
      inProgress,
      waitingCustomer,
      resolved,
      closed,
      breached,
      atRisk,
      avgResolutionHours: Math.round(avgResolutionTime * 100) / 100,
    };
  }

  /** Scheduled job: persist SLA transitions and fire notifications */
  async refreshAllSla() {
    const active = await this.prisma.ticket.findMany({
      where: { status: { notIn: ['RESOLVED', 'CLOSED'] } },
      select: {
        id: true,
        slaDeadline: true,
        status: true,
        priority: true,
        createdAt: true,
        slaStatus: true,
        assignedToId: true,
        ticketNumber: true,
      },
    });

    let changed = 0;
    for (const t of active) {
      const computed = this.computeSlaStatus(t);
      if (computed !== t.slaStatus) {
        await this.prisma.ticket
          .update({ where: { id: t.id }, data: { slaStatus: computed } })
          .catch(() => undefined);
        changed++;
        if (computed === SLAStatus.BREACHED) {
          await this.notificationsService.notifySlaBreach(t);
        } else if (computed === SLAStatus.AT_RISK) {
          await this.notificationsService.notifySlaWarning(t);
        }
      }
    }
    return changed;
  }
}
