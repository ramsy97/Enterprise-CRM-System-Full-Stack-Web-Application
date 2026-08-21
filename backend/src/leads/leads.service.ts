import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { AuditService } from '@/common/services/audit.service';
import { NotificationsService } from '@/notifications/notifications.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { ConvertLeadDto } from './dto/convert-lead.dto';
import { QueryLeadDto } from './dto/query-lead.dto';
import { Prisma, LeadScore, LeadStatus } from '@prisma/client';

@Injectable()
export class LeadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly notificationsService: NotificationsService,
  ) {}

  private async generateCode(
    model: 'lead' | 'customer' | 'opportunity' | 'quotation' | 'ticket',
    tx?: Prisma.TransactionClient,
  ): Promise<string> {
    const client = tx ?? this.prisma;
    const prefixes = {
      lead: ['LED', 'leadCode'],
      customer: ['CUS', 'customerCode'],
      opportunity: ['OPP', 'opportunityCode'],
      quotation: ['QUO', 'quotationNumber'],
      ticket: ['TKT', 'ticketNumber'],
    } as const;
    const [prefix, field] = prefixes[model];
    const delegate = client[model] as unknown as {
      findFirst: (args: unknown) => Promise<Record<string, string> | null>;
    };
    const last = await delegate.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { [field]: true },
    });
    if (!last) return `${prefix}-000001`;
    const lastNumber = parseInt(last[field].split('-')[1], 10);
    return `${prefix}-${String(lastNumber + 1).padStart(6, '0')}`;
  }

  /**
   * PRD lead scoring classification:
   *   0-30 Cold, 31-60 Warm, 61-100 Hot
   */
  calculateScoreCategory(score: number): LeadScore {
    if (score >= 61) return LeadScore.HOT;
    if (score >= 31) return LeadScore.WARM;
    return LeadScore.COLD;
  }

  async create(createLeadDto: CreateLeadDto, userId: string) {
    const leadCode = await this.generateCode('lead');

    if (createLeadDto.sourceId) {
      const source = await this.prisma.leadSource.findUnique({
        where: { id: createLeadDto.sourceId },
      });
      if (!source) throw new NotFoundException('Lead source not found');
    }

    if (createLeadDto.campaignId) {
      const campaign = await this.prisma.campaign.findUnique({
        where: { id: createLeadDto.campaignId },
      });
      if (!campaign) throw new NotFoundException('Campaign not found');
    }

    if (createLeadDto.ownerId) {
      const owner = await this.prisma.user.findUnique({
        where: { id: createLeadDto.ownerId },
      });
      if (!owner) throw new NotFoundException('Owner user not found');
    }

    // Business rule: a lead must have an owner
    const ownerId = createLeadDto.ownerId ?? userId;

    const score = createLeadDto.score ?? 0;
    const scoreCategory =
      score > 0
        ? this.calculateScoreCategory(score)
        : LeadScore.COLD;

    const lead = await this.prisma.lead.create({
      data: {
        leadCode,
        firstName: createLeadDto.firstName,
        lastName: createLeadDto.lastName,
        company: createLeadDto.company,
        email: createLeadDto.email,
        phone: createLeadDto.phone,
        industry: createLeadDto.industry,
        position: createLeadDto.position,
        sourceId: createLeadDto.sourceId,
        campaignId: createLeadDto.campaignId,
        ownerId,
        score,
        scoreCategory,
        notes: createLeadDto.notes,
      },
      include: this.leadInclude(),
    });

    await this.prisma.timelineItem.create({
      data: {
        type: 'LEAD_CREATED',
        title: `Lead ${lead.leadCode} created`,
        description: `${lead.firstName} ${lead.lastName ?? ''} @ ${lead.company ?? 'Unknown company'}`,
        module: 'leads',
        recordId: lead.id,
        leadId: lead.id,
      },
    });

    await this.auditService.log({
      userId,
      action: 'CREATE',
      module: 'leads',
      recordId: lead.id,
      recordLabel: lead.leadCode,
      newData: lead as unknown as object,
    });

    if (ownerId !== userId) {
      await this.notificationsService.notifyLeadAssignment(ownerId, lead);
    }

    return lead;
  }

  private leadInclude() {
    return {
      source: true,
      campaign: true,
      owner: {
        select: { id: true, firstName: true, lastName: true, email: true },
      },
    } satisfies Prisma.LeadInclude;
  }

  async findAll(queryDto: QueryLeadDto) {
    const {
      page,
      limit,
      search,
      sortBy,
      sortOrder,
      status,
      sourceId,
      ownerId,
      scoreCategory,
      campaignId,
    } = queryDto;
    const skip = (page - 1) * limit;

    const where: Prisma.LeadWhereInput = { deletedAt: null };

    if (status) where.status = status as LeadStatus;
    if (sourceId) where.sourceId = sourceId;
    if (ownerId) where.ownerId = ownerId;
    if (scoreCategory) where.scoreCategory = scoreCategory as LeadScore;
    if (campaignId) where.campaignId = campaignId;

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { company: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { leadCode: { contains: search, mode: 'insensitive' } },
      ];
    }

    const allowedSortFields = [
      'firstName',
      'lastName',
      'company',
      'score',
      'status',
      'createdAt',
      'updatedAt',
    ];
    const actualSortBy = allowedSortFields.includes(sortBy)
      ? sortBy
      : 'createdAt';

    const [leads, total] = await Promise.all([
      this.prisma.lead.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [actualSortBy]: sortOrder },
        include: this.leadInclude(),
      }),
      this.prisma.lead.count({ where }),
    ]);

    return {
      data: leads,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const lead = await this.prisma.lead.findUnique({
      where: { id },
      include: {
        ...this.leadInclude(),
        convertedCustomer: {
          select: { id: true, companyName: true, customerCode: true },
        },
        convertedContact: {
          select: { id: true, firstName: true, lastName: true },
        },
        convertedOpportunity: {
          select: { id: true, name: true, opportunityCode: true },
        },
        activities: {
          orderBy: { createdAt: 'desc' },
          include: {
            assignedTo: {
              select: { id: true, firstName: true, lastName: true },
            },
          },
        },
        timelineItems: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!lead || lead.deletedAt) {
      throw new NotFoundException('Lead not found');
    }

    return lead;
  }

  async update(id: string, updateLeadDto: UpdateLeadDto, userId: string) {
    const existing = await this.prisma.lead.findUnique({ where: { id } });

    if (!existing || existing.deletedAt) {
      throw new NotFoundException('Lead not found');
    }

    if (existing.status === 'CONVERTED') {
      throw new BadRequestException('Cannot update a converted lead');
    }

    if (updateLeadDto.status && updateLeadDto.status === 'CONVERTED') {
      throw new BadRequestException(
        'Use the convert endpoint to convert a lead',
      );
    }

    if (updateLeadDto.sourceId) {
      const source = await this.prisma.leadSource.findUnique({
        where: { id: updateLeadDto.sourceId },
      });
      if (!source) throw new NotFoundException('Lead source not found');
    }

    if (updateLeadDto.ownerId) {
      const owner = await this.prisma.user.findUnique({
        where: { id: updateLeadDto.ownerId },
      });
      if (!owner) throw new NotFoundException('Owner user not found');
    }

    const data: Prisma.LeadUpdateInput = {};

    if (updateLeadDto.firstName) data.firstName = updateLeadDto.firstName;
    if (updateLeadDto.lastName !== undefined)
      data.lastName = updateLeadDto.lastName;
    if (updateLeadDto.company !== undefined)
      data.company = updateLeadDto.company;
    if (updateLeadDto.email !== undefined) data.email = updateLeadDto.email;
    if (updateLeadDto.phone !== undefined) data.phone = updateLeadDto.phone;
    if (updateLeadDto.industry !== undefined)
      data.industry = updateLeadDto.industry;
    if (updateLeadDto.position !== undefined)
      data.position = updateLeadDto.position;
    if (updateLeadDto.notes !== undefined) data.notes = updateLeadDto.notes;
    if (updateLeadDto.sourceId !== undefined) {
      data.source = updateLeadDto.sourceId
        ? { connect: { id: updateLeadDto.sourceId } }
        : { disconnect: true };
    }
    if (updateLeadDto.campaignId !== undefined) {
      data.campaign = updateLeadDto.campaignId
        ? { connect: { id: updateLeadDto.campaignId } }
        : { disconnect: true };
    }
    if (updateLeadDto.ownerId !== undefined) {
      data.owner = updateLeadDto.ownerId
        ? { connect: { id: updateLeadDto.ownerId } }
        : { disconnect: true };
    }

    if (updateLeadDto.score !== undefined) {
      data.score = updateLeadDto.score;
      data.scoreCategory = this.calculateScoreCategory(updateLeadDto.score);
    }

    const statusChanged =
      updateLeadDto.status && updateLeadDto.status !== existing.status;
    if (statusChanged) {
      data.status = updateLeadDto.status;
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const lead = await tx.lead.update({
        where: { id },
        data,
        include: this.leadInclude(),
      });

      // PRD: every status change must be recorded
      if (statusChanged) {
        await tx.timelineItem.create({
          data: {
            type: 'LEAD_STATUS_CHANGED',
            title: `Status changed to ${updateLeadDto.status}`,
            description: `Lead ${lead.leadCode}: ${existing.status} → ${updateLeadDto.status}`,
            module: 'leads',
            recordId: lead.id,
            leadId: lead.id,
            metadata: {
              from: existing.status,
              to: updateLeadDto.status,
            },
          },
        });

        await this.auditService.log({
          userId,
          action: 'STATUS_CHANGE',
          module: 'leads',
          recordId: lead.id,
          recordLabel: lead.leadCode,
          oldData: { status: existing.status },
          newData: { status: updateLeadDto.status },
        });
      }

      return lead;
    });

    await this.auditService.log({
      userId,
      action: 'UPDATE',
      module: 'leads',
      recordId: updated.id,
      recordLabel: updated.leadCode,
      oldData: existing as unknown as object,
      newData: updated as unknown as object,
    });

    if (
      updateLeadDto.ownerId &&
      updateLeadDto.ownerId !== existing.ownerId
    ) {
      await this.notificationsService.notifyLeadAssignment(
        updateLeadDto.ownerId,
        updated,
      );
    }

    return updated;
  }

  async convert(id: string, userId: string, convertLeadDto: ConvertLeadDto) {
    const lead = await this.prisma.lead.findUnique({
      where: { id },
      include: { source: { select: { name: true } } },
    });

    if (!lead || lead.deletedAt) {
      throw new NotFoundException('Lead not found');
    }

    if (lead.status === 'CONVERTED') {
      throw new BadRequestException('Lead is already converted');
    }

    if (lead.status !== 'QUALIFIED') {
      throw new BadRequestException(
        'Only qualified leads can be converted. Qualify the lead first.',
      );
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const customerCode = await this.generateCode('customer', tx);

      const customer = await tx.customer.create({
        data: {
          customerCode,
          companyName:
            convertLeadDto.customerName ||
            lead.company ||
            `${lead.firstName} ${lead.lastName ?? ''}`.trim(),
          industry: lead.industry,
          phone: lead.phone,
          email: lead.email,
          ownerId: lead.ownerId ?? userId,
          status: 'ACTIVE',
        },
      });

      const contact = await tx.contact.create({
        data: {
          firstName: lead.firstName,
          lastName: lead.lastName ?? '',
          email: lead.email,
          phone: lead.phone,
          position: lead.position,
          isPrimary: true,
          customerId: customer.id,
        },
      });

      const opportunityCode = await this.generateCode('opportunity', tx);

      const opportunity = await tx.opportunity.create({
        data: {
          opportunityCode,
          name: convertLeadDto.opportunityName,
          customerId: customer.id,
          contactId: contact.id,
          ownerId: lead.ownerId ?? userId,
          amount: convertLeadDto.amount ?? 0,
          probability: 10,
          expectedCloseDate: convertLeadDto.expectedCloseDate
            ? new Date(convertLeadDto.expectedCloseDate)
            : null,
          notes: convertLeadDto.notes,
          stage: 'NEW',
          source: lead.source?.name ?? null,
          leadId: lead.id,
        },
      });

      await tx.opportunityStageHistory.create({
        data: {
          opportunityId: opportunity.id,
          toStage: 'NEW',
          changedById: userId,
          notes: 'Created via lead conversion',
        },
      });

      await tx.lead.update({
        where: { id },
        data: {
          status: 'CONVERTED',
          convertedAt: new Date(),
          convertedCustomerId: customer.id,
          convertedContactId: contact.id,
          convertedOpportunityId: opportunity.id,
        },
      });

      await tx.timelineItem.createMany({
        data: [
          {
            type: 'LEAD_CONVERTED',
            title: `Lead ${lead.leadCode} converted`,
            description: `Converted into customer ${customer.customerCode}, contact and opportunity ${opportunity.opportunityCode}`,
            module: 'leads',
            recordId: lead.id,
            leadId: lead.id,
            customerId: customer.id,
            opportunityId: opportunity.id,
          },
          {
            type: 'OPPORTUNITY_CREATED',
            title: `Opportunity ${opportunity.opportunityCode} created`,
            description: opportunity.name,
            module: 'opportunities',
            recordId: opportunity.id,
            customerId: customer.id,
            opportunityId: opportunity.id,
          },
        ],
      });

      return { customer, contact, opportunity };
    });

    await this.auditService.log({
      userId,
      action: 'CONVERT',
      module: 'leads',
      recordId: lead.id,
      recordLabel: lead.leadCode,
      newData: {
        customerId: result.customer.id,
        contactId: result.contact.id,
        opportunityId: result.opportunity.id,
      },
    });

    return {
      customerId: result.customer.id,
      contactId: result.contact.id,
      opportunityId: result.opportunity.id,
      customer: result.customer,
      contact: result.contact,
      opportunity: result.opportunity,
    };
  }

  async assign(id: string, ownerId: string, userId: string) {
    const lead = await this.prisma.lead.findUnique({ where: { id } });

    if (!lead || lead.deletedAt) {
      throw new NotFoundException('Lead not found');
    }

    const owner = await this.prisma.user.findUnique({
      where: { id: ownerId },
    });

    if (!owner || !owner.isActive) {
      throw new NotFoundException('User not found or inactive');
    }

    const updatedLead = await this.prisma.lead.update({
      where: { id },
      data: { ownerId },
      include: this.leadInclude(),
    });

    await this.prisma.timelineItem.create({
      data: {
        type: 'LEAD_ASSIGNED',
        title: `Lead assigned to ${owner.firstName} ${owner.lastName}`,
        module: 'leads',
        recordId: lead.id,
        leadId: lead.id,
        metadata: { previousOwnerId: lead.ownerId, newOwnerId: ownerId },
      },
    });

    await this.auditService.log({
      userId,
      action: 'ASSIGN',
      module: 'leads',
      recordId: lead.id,
      recordLabel: lead.leadCode,
      oldData: { ownerId: lead.ownerId },
      newData: { ownerId },
    });

    if (ownerId !== userId) {
      await this.notificationsService.notifyLeadAssignment(ownerId, updatedLead);
    }

    return updatedLead;
  }

  async remove(id: string, userId: string) {
    const lead = await this.prisma.lead.findUnique({ where: { id } });

    if (!lead || lead.deletedAt) {
      throw new NotFoundException('Lead not found');
    }

    if (lead.status === 'CONVERTED') {
      throw new BadRequestException('Cannot delete a converted lead');
    }

    await this.prisma.lead.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    await this.auditService.log({
      userId,
      action: 'DELETE',
      module: 'leads',
      recordId: id,
      recordLabel: lead.leadCode,
      oldData: lead as unknown as object,
    });

    return { message: 'Lead deleted successfully' };
  }
}
