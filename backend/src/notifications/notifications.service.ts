import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { NotificationType } from '@prisma/client';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createNotificationDto: CreateNotificationDto) {
    return this.prisma.notification.create({
      data: {
        type: createNotificationDto.type,
        title: createNotificationDto.title,
        message: createNotificationDto.message,
        userId: createNotificationDto.userId,
        link: createNotificationDto.link,
        metadata: createNotificationDto.metadata || undefined,
      },
    });
  }

  async findAllForUser(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const [notifications, total] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.notification.count({ where: { userId } }),
    ]);

    return {
      data: notifications,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async markRead(id: string, userId: string) {
    const notification = await this.prisma.notification.findUnique({ where: { id } });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    if (notification.userId !== userId) {
      throw new NotFoundException('Notification not found');
    }

    return this.prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
  }

  async markAllRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });

    return { message: 'All notifications marked as read' };
  }

  async getUnreadCount(userId: string) {
    const count = await this.prisma.notification.count({
      where: { userId, isRead: false },
    });

    return { count };
  }

  private async push(input: {
    userId: string;
    type: NotificationType;
    title: string;
    message: string;
    link?: string;
    metadata?: Record<string, unknown>;
  }) {
    try {
      await this.prisma.notification.create({
        data: {
          userId: input.userId,
          type: input.type,
          title: input.title,
          message: input.message,
          link: input.link,
          metadata: input.metadata as object | undefined,
        },
      });
    } catch {
      // Notifications must never break the business flow
    }
  }

  async notifyLeadAssignment(
    userId: string,
    lead: { id: string; leadCode: string; firstName: string; company?: string | null },
  ) {
    await this.push({
      userId,
      type: NotificationType.LEAD_ASSIGNMENT,
      title: 'New lead assigned to you',
      message: `Lead ${lead.leadCode}: ${lead.firstName} ${lead.company ? `@ ${lead.company}` : ''}`.trim(),
      link: `/leads/${lead.id}`,
      metadata: { leadId: lead.id },
    });
  }

  async notifyQuotationApproval(
    userId: string,
    quotation: { id: string; quotationNumber: string },
  ) {
    await this.push({
      userId,
      type: NotificationType.QUOTATION_APPROVAL,
      title: 'Quotation approved',
      message: `Quotation ${quotation.quotationNumber} has been approved`,
      link: `/quotations/${quotation.id}`,
      metadata: { quotationId: quotation.id },
    });
  }

  async notifyQuotationRejection(
    userId: string,
    quotation: { id: string; quotationNumber: string },
    reason?: string,
  ) {
    await this.push({
      userId,
      type: NotificationType.QUOTATION_REJECTION,
      title: 'Quotation rejected',
      message: `Quotation ${quotation.quotationNumber} was rejected${reason ? `: ${reason}` : ''}`,
      link: `/quotations/${quotation.id}`,
      metadata: { quotationId: quotation.id },
    });
  }

  async notifyQuotationApprovalRequested(
    approverIds: string[],
    quotation: { id: string; quotationNumber: string; grandTotal: number },
  ) {
    await Promise.all(
      approverIds.map((userId) =>
        this.push({
          userId,
          type: NotificationType.QUOTATION_APPROVAL,
          title: 'Quotation approval required',
          message: `Quotation ${quotation.quotationNumber} requires your approval`,
          link: `/quotations/${quotation.id}`,
          metadata: { quotationId: quotation.id },
        }),
      ),
    );
  }

  async notifyTicketAssignment(
    userId: string,
    ticket: { id: string; ticketNumber: string; subject: string },
  ) {
    await this.push({
      userId,
      type: NotificationType.TICKET_ASSIGNMENT,
      title: 'New ticket assigned to you',
      message: `Ticket ${ticket.ticketNumber}: ${ticket.subject}`,
      link: `/tickets/${ticket.id}`,
      metadata: { ticketId: ticket.id },
    });
  }

  async notifyTicketResolution(
    userId: string,
    ticket: { id: string; ticketNumber: string },
  ) {
    await this.push({
      userId,
      type: NotificationType.TICKET_RESOLUTION,
      title: 'Ticket resolved',
      message: `Ticket ${ticket.ticketNumber} has been resolved`,
      link: `/tickets/${ticket.id}`,
      metadata: { ticketId: ticket.id },
    });
  }

  async notifySlaWarning(ticket: {
    id: string;
    ticketNumber: string;
    assignedToId?: string | null;
  }) {
    if (!ticket.assignedToId) return;
    await this.push({
      userId: ticket.assignedToId,
      type: NotificationType.SLA_WARNING,
      title: 'SLA at risk',
      message: `Ticket ${ticket.ticketNumber} is approaching its SLA deadline`,
      link: `/tickets/${ticket.id}`,
      metadata: { ticketId: ticket.id },
    });
  }

  async notifySlaBreach(ticket: {
    id: string;
    ticketNumber: string;
    assignedToId?: string | null;
  }) {
    if (!ticket.assignedToId) return;
    await this.push({
      userId: ticket.assignedToId,
      type: NotificationType.SLA_BREACH,
      title: 'SLA breached',
      message: `Ticket ${ticket.ticketNumber} has breached its SLA deadline`,
      link: `/tickets/${ticket.id}`,
      metadata: { ticketId: ticket.id },
    });
  }
}
