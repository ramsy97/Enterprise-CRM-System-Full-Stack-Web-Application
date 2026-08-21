import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { CreateActivityDto } from './dto/create-activity.dto';
import { UpdateActivityDto } from './dto/update-activity.dto';
import { QueryActivityDto } from './dto/query-activity.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class ActivitiesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, createActivityDto: CreateActivityDto) {
    if (createActivityDto.customerId) {
      const customer = await this.prisma.customer.findUnique({
        where: { id: createActivityDto.customerId },
      });
      if (!customer) {
        throw new NotFoundException('Customer not found');
      }
    }

    if (createActivityDto.leadId) {
      const lead = await this.prisma.lead.findUnique({
        where: { id: createActivityDto.leadId },
      });
      if (!lead) {
        throw new NotFoundException('Lead not found');
      }
    }

    if (createActivityDto.opportunityId) {
      const opportunity = await this.prisma.opportunity.findUnique({
        where: { id: createActivityDto.opportunityId },
      });
      if (!opportunity) {
        throw new NotFoundException('Opportunity not found');
      }
    }

    return this.prisma.activity.create({
      data: {
        type: createActivityDto.type,
        subject: createActivityDto.subject,
        description: createActivityDto.description,
        priority: createActivityDto.priority,
        dueDate: createActivityDto.dueDate ? new Date(createActivityDto.dueDate) : null,
        customerId: createActivityDto.customerId,
        leadId: createActivityDto.leadId,
        opportunityId: createActivityDto.opportunityId,
        ticketId: createActivityDto.ticketId,
        assignedToId: createActivityDto.assignedToId || userId,
      },
      include: {
        customer: { select: { id: true, companyName: true } },
        lead: { select: { id: true, firstName: true, lastName: true } },
        opportunity: { select: { id: true, name: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  async findAll(queryDto: QueryActivityDto) {
    const { page, limit, search, sortBy, sortOrder, customerId, leadId, opportunityId, ticketId, status, type } = queryDto;
    const skip = (page - 1) * limit;

    const where: Prisma.ActivityWhereInput = {};

    if (customerId) where.customerId = customerId;
    if (leadId) where.leadId = leadId;
    if (opportunityId) where.opportunityId = opportunityId;
    if (ticketId) where.ticketId = ticketId;
    if (status) where.status = status;
    if (type) where.type = type;

    if (search) {
      where.OR = [
        { subject: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const allowedSortFields = ['subject', 'type', 'status', 'priority', 'dueDate', 'createdAt'];
    const actualSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';

    const [activities, total] = await Promise.all([
      this.prisma.activity.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [actualSortBy]: sortOrder },
        include: {
          customer: { select: { id: true, companyName: true } },
          lead: { select: { id: true, firstName: true, lastName: true } },
          opportunity: { select: { id: true, name: true } },
          ticket: { select: { id: true, ticketNumber: true, subject: true } },
          assignedTo: { select: { id: true, firstName: true, lastName: true } },
        },
      }),
      this.prisma.activity.count({ where }),
    ]);

    return {
      data: activities,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const activity = await this.prisma.activity.findUnique({
      where: { id },
      include: {
        customer: true,
        lead: true,
        opportunity: true,
        ticket: true,
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    if (!activity) {
      throw new NotFoundException('Activity not found');
    }

    return activity;
  }

  async update(id: string, updateActivityDto: UpdateActivityDto) {
    const existing = await this.prisma.activity.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundException('Activity not found');
    }

    const data: Prisma.ActivityUpdateInput = {};

    if (updateActivityDto.type) data.type = updateActivityDto.type;
    if (updateActivityDto.subject) data.subject = updateActivityDto.subject;
    if (updateActivityDto.description !== undefined) data.description = updateActivityDto.description;
    if (updateActivityDto.priority) data.priority = updateActivityDto.priority;
    if (updateActivityDto.status) {
      data.status = updateActivityDto.status;
      if (updateActivityDto.status === 'COMPLETED') {
        data.completedAt = new Date();
      }
    }
    if (updateActivityDto.dueDate !== undefined) {
      data.dueDate = updateActivityDto.dueDate ? new Date(updateActivityDto.dueDate) : null;
    }
    if (updateActivityDto.assignedToId) {
      data.assignedTo = { connect: { id: updateActivityDto.assignedToId } };
    }

    return this.prisma.activity.update({
      where: { id },
      data,
      include: {
        customer: { select: { id: true, companyName: true } },
        lead: { select: { id: true, firstName: true, lastName: true } },
        opportunity: { select: { id: true, name: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  async remove(id: string) {
    const activity = await this.prisma.activity.findUnique({ where: { id } });

    if (!activity) {
      throw new NotFoundException('Activity not found');
    }

    await this.prisma.activity.delete({ where: { id } });

    return { message: 'Activity deleted successfully' };
  }
}
