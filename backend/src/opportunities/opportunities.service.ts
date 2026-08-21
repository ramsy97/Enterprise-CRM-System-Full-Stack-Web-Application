import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { AuditService } from '@/common/services/audit.service';
import { CreateOpportunityDto } from './dto/create-opportunity.dto';
import { UpdateOpportunityDto } from './dto/update-opportunity.dto';
import { UpdateStageDto } from './dto/update-stage.dto';
import { QueryOpportunityDto } from './dto/query-opportunity.dto';
import { Prisma, OpportunityStage } from '@prisma/client';

/** Roles allowed to operate on any opportunity regardless of owner */
const GLOBAL_ACCESS_ROLES = [
  'SUPER_ADMIN',
  'SALES_MANAGER',
  'MANAGEMENT',
];

@Injectable()
export class OpportunitiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private async generateOpportunityCode(
    tx?: Prisma.TransactionClient,
  ): Promise<string> {
    const client = tx ?? this.prisma;
    const lastOpp = await client.opportunity.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { opportunityCode: true },
    });

    if (!lastOpp) return 'OPP-000001';
    const lastNumber = parseInt(lastOpp.opportunityCode.split('-')[1], 10);
    return `OPP-${String(lastNumber + 1).padStart(6, '0')}`;
  }

  private assertOwnership(
    ownerId: string | null | undefined,
    userId: string,
    role: string,
  ) {
    if (GLOBAL_ACCESS_ROLES.includes(role)) return;
    if (ownerId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to modify this opportunity',
      );
    }
  }

  async create(createOpportunityDto: CreateOpportunityDto, userId: string, _role: string) {
    const opportunityCode = await this.generateOpportunityCode();

    if (!createOpportunityDto.customerId) {
      throw new BadRequestException('Opportunity must be linked to a customer');
    }
    const customer = await this.prisma.customer.findUnique({
      where: { id: createOpportunityDto.customerId },
    });
    if (!customer || customer.deletedAt) {
      throw new NotFoundException('Customer not found');
    }

    if (createOpportunityDto.contactId) {
      const contact = await this.prisma.contact.findUnique({
        where: { id: createOpportunityDto.contactId },
      });
      if (!contact) throw new NotFoundException('Contact not found');
    }

    // Business rule: opportunity must have a sales owner
    const ownerId = createOpportunityDto.ownerId ?? userId;

    const opportunity = await this.prisma.$transaction(async (tx) => {
      const opp = await tx.opportunity.create({
        data: {
          opportunityCode,
          name: createOpportunityDto.name,
          customerId: createOpportunityDto.customerId,
          contactId: createOpportunityDto.contactId,
          ownerId,
          amount: createOpportunityDto.amount ?? 0,
          probability: createOpportunityDto.probability ?? 10,
          expectedCloseDate: createOpportunityDto.expectedCloseDate
            ? new Date(createOpportunityDto.expectedCloseDate)
            : null,
          source: createOpportunityDto.source,
          notes: createOpportunityDto.notes,
          stage: 'NEW',
        },
      });

      await tx.opportunityStageHistory.create({
        data: {
          opportunityId: opp.id,
          toStage: 'NEW',
          changedById: userId,
          notes: 'Opportunity created',
        },
      });

      await tx.timelineItem.create({
        data: {
          type: 'OPPORTUNITY_CREATED',
          title: `Opportunity ${opp.opportunityCode} created`,
          description: opp.name,
          module: 'opportunities',
          recordId: opp.id,
          customerId: opp.customerId,
          opportunityId: opp.id,
        },
      });

      return opp;
    });

    await this.auditService.log({
      userId,
      action: 'CREATE',
      module: 'opportunities',
      recordId: opportunity.id,
      recordLabel: opportunity.opportunityCode,
      newData: opportunity as unknown as object,
    });

    return this.findOne(opportunity.id);
  }

  async findAll(queryDto: QueryOpportunityDto) {
    const {
      page,
      limit,
      search,
      sortBy,
      sortOrder,
      stage,
      customerId,
      ownerId,
    } = queryDto;
    const skip = (page - 1) * limit;

    const where: Prisma.OpportunityWhereInput = { deletedAt: null };

    if (stage) where.stage = stage as OpportunityStage;
    if (customerId) where.customerId = customerId;
    if (ownerId) where.ownerId = ownerId;

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { opportunityCode: { contains: search, mode: 'insensitive' } },
        { source: { contains: search, mode: 'insensitive' } },
      ];
    }

    const allowedSortFields = [
      'name',
      'amount',
      'probability',
      'stage',
      'createdAt',
      'updatedAt',
      'expectedCloseDate',
    ];
    const actualSortBy = allowedSortFields.includes(sortBy)
      ? sortBy
      : 'createdAt';

    const [opportunities, total] = await Promise.all([
      this.prisma.opportunity.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [actualSortBy]: sortOrder },
        include: {
          customer: { select: { id: true, companyName: true } },
          contact: { select: { id: true, firstName: true, lastName: true } },
          owner: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
          _count: { select: { activities: true, quotations: true } },
        },
      }),
      this.prisma.opportunity.count({ where }),
    ]);

    return {
      data: opportunities,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const opportunity = await this.prisma.opportunity.findUnique({
      where: { id },
      include: {
        customer: true,
        contact: true,
        owner: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        lead: { select: { id: true, leadCode: true, firstName: true, lastName: true } },
        stageHistory: {
          orderBy: { createdAt: 'desc' },
          include: {
            changedBy: { select: { id: true, firstName: true, lastName: true } },
          },
        },
        activities: {
          orderBy: { createdAt: 'desc' },
          include: {
            assignedTo: {
              select: { id: true, firstName: true, lastName: true },
            },
          },
        },
        quotations: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            quotationNumber: true,
            status: true,
            grandTotal: true,
            createdAt: true,
          },
        },
        timelineItems: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!opportunity || opportunity.deletedAt) {
      throw new NotFoundException('Opportunity not found');
    }

    return opportunity;
  }

  async update(
    id: string,
    updateOpportunityDto: UpdateOpportunityDto,
    userId: string,
    role: string,
  ) {
    const existing = await this.prisma.opportunity.findUnique({
      where: { id },
    });

    if (!existing || existing.deletedAt) {
      throw new NotFoundException('Opportunity not found');
    }

    this.assertOwnership(existing.ownerId, userId, role);

    if (
      existing.stage === 'WON' ||
      existing.stage === 'LOST'
    ) {
      throw new BadRequestException(
        'Closed opportunities cannot be edited. Reopen is not permitted.',
      );
    }

    if (updateOpportunityDto.customerId) {
      const customer = await this.prisma.customer.findUnique({
        where: { id: updateOpportunityDto.customerId },
      });
      if (!customer) throw new NotFoundException('Customer not found');
    }

    if (updateOpportunityDto.ownerId) {
      const owner = await this.prisma.user.findUnique({
        where: { id: updateOpportunityDto.ownerId },
      });
      if (!owner) throw new NotFoundException('Owner user not found');
    }

    const data: Prisma.OpportunityUpdateInput = {};

    if (updateOpportunityDto.name) data.name = updateOpportunityDto.name;
    if (updateOpportunityDto.amount !== undefined)
      data.amount = updateOpportunityDto.amount;
    if (updateOpportunityDto.probability !== undefined)
      data.probability = updateOpportunityDto.probability;
    if (updateOpportunityDto.expectedCloseDate !== undefined) {
      data.expectedCloseDate = updateOpportunityDto.expectedCloseDate
        ? new Date(updateOpportunityDto.expectedCloseDate)
        : null;
    }
    if (updateOpportunityDto.source !== undefined)
      data.source = updateOpportunityDto.source;
    if (updateOpportunityDto.notes !== undefined)
      data.notes = updateOpportunityDto.notes;
    if (updateOpportunityDto.customerId !== undefined) {
      data.customer = updateOpportunityDto.customerId
        ? { connect: { id: updateOpportunityDto.customerId } }
        : { disconnect: true };
    }
    if (updateOpportunityDto.contactId !== undefined) {
      data.contact = updateOpportunityDto.contactId
        ? { connect: { id: updateOpportunityDto.contactId } }
        : { disconnect: true };
    }
    if (updateOpportunityDto.ownerId !== undefined) {
      data.owner = updateOpportunityDto.ownerId
        ? { connect: { id: updateOpportunityDto.ownerId } }
        : { disconnect: true };
    }

    const updated = await this.prisma.opportunity.update({
      where: { id },
      data,
      include: {
        customer: { select: { id: true, companyName: true } },
        contact: { select: { id: true, firstName: true, lastName: true } },
        owner: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });

    await this.auditService.log({
      userId,
      action: 'UPDATE',
      module: 'opportunities',
      recordId: updated.id,
      recordLabel: updated.opportunityCode,
      oldData: existing as unknown as object,
      newData: updated as unknown as object,
    });

    return updated;
  }

  /**
   * Allowed forward transitions. Won/Lost are terminal.
   */
  private static readonly STAGE_ORDER: OpportunityStage[] = [
    'NEW',
    'QUALIFICATION',
    'NEEDS_ANALYSIS',
    'PROPOSAL',
    'NEGOTIATION',
  ];

  async updateStage(
    id: string,
    userId: string,
    role: string,
    updateStageDto: UpdateStageDto,
  ) {
    const opportunity = await this.prisma.opportunity.findUnique({
      where: { id },
    });

    if (!opportunity || opportunity.deletedAt) {
      throw new NotFoundException('Opportunity not found');
    }

    this.assertOwnership(opportunity.ownerId, userId, role);

    if (opportunity.stage === 'WON' || opportunity.stage === 'LOST') {
      throw new BadRequestException(
        `Cannot change stage of a ${opportunity.stage.toLowerCase()} opportunity`,
      );
    }

    const nextStage = updateStageDto.stage;

    if (nextStage === opportunity.stage) {
      throw new BadRequestException('Opportunity is already in that stage');
    }

    // Business rule: stages must follow the pipeline order (backwards allowed for correction)
    if (
      nextStage !== 'WON' &&
      nextStage !== 'LOST'
    ) {
      const fromIdx = OpportunitiesService.STAGE_ORDER.indexOf(opportunity.stage);
      const toIdx = OpportunitiesService.STAGE_ORDER.indexOf(nextStage);
      if (fromIdx !== -1 && toIdx !== -1 && toIdx > fromIdx + 1) {
        throw new BadRequestException(
          `Cannot skip stages: cannot move from ${opportunity.stage} directly to ${nextStage}`,
        );
      }
    }

    // Business rule: LOST requires a loss reason; WON requires confirmation flag
    if (nextStage === 'LOST' && !updateStageDto.lossReason) {
      throw new BadRequestException('A loss reason is required to mark an opportunity as LOST');
    }
    if (nextStage === 'WON' && !updateStageDto.confirmed) {
      throw new BadRequestException(
        'Marking an opportunity as WON requires explicit confirmation',
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const data: Prisma.OpportunityUpdateInput = { stage: nextStage };

      if (updateStageDto.lossReason) data.lossReason = updateStageDto.lossReason;

      if (nextStage === 'WON') {
        data.wonAt = new Date();
        data.probability = 100;
      } else if (nextStage === 'LOST') {
        data.lostAt = new Date();
        data.probability = 0;
      }

      const opp = await tx.opportunity.update({
        where: { id },
        data,
        include: {
          customer: { select: { id: true, companyName: true } },
          owner: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
        },
      });

      await tx.opportunityStageHistory.create({
        data: {
          opportunityId: id,
          fromStage: opportunity.stage,
          toStage: nextStage,
          changedById: userId,
          notes: updateStageDto.notes ?? updateStageDto.lossReason ?? null,
        },
      });

      await tx.timelineItem.create({
        data: {
          type: 'OPPORTUNITY_STAGE_CHANGED',
          title: `Stage moved to ${nextStage}`,
          description: `${opp.opportunityCode}: ${opportunity.stage} → ${nextStage}`,
          module: 'opportunities',
          recordId: opp.id,
          customerId: opp.customerId,
          opportunityId: opp.id,
          metadata: { from: opportunity.stage, to: nextStage },
        },
      });

      // Business rule: when a deal is won the customer becomes active and revenue accrues
      if (nextStage === 'WON' && opp.customerId) {
        await tx.customer.update({
          where: { id: opp.customerId },
          data: {
            status: 'ACTIVE',
            revenue: { increment: opp.amount },
          },
        });
      }

      return opp;
    });

    await this.auditService.log({
      userId,
      action: 'STATUS_CHANGE',
      module: 'opportunities',
      recordId: updated.id,
      recordLabel: updated.opportunityCode,
      oldData: { stage: opportunity.stage },
      newData: { stage: nextStage },
    });

    return updated;
  }

  async getPipeline(userId?: string) {
    const stages: OpportunityStage[] = [
      'NEW',
      'QUALIFICATION',
      'NEEDS_ANALYSIS',
      'PROPOSAL',
      'NEGOTIATION',
      'WON',
      'LOST',
    ];

    const where: Prisma.OpportunityWhereInput = { deletedAt: null };
    if (userId) where.ownerId = userId;

    const pipeline = await Promise.all(
      stages.map(async (stage) => {
        const opportunities = await this.prisma.opportunity.findMany({
          where: { ...where, stage },
          select: {
            id: true,
            name: true,
            opportunityCode: true,
            amount: true,
            probability: true,
            expectedCloseDate: true,
            stage: true,
            customer: { select: { id: true, companyName: true } },
            owner: { select: { id: true, firstName: true, lastName: true } },
          },
          orderBy: { createdAt: 'desc' },
        });

        const totalAmount = opportunities.reduce((sum, opp) => sum + opp.amount, 0);
        const weightedAmount = opportunities.reduce(
          (sum, opp) => sum + opp.amount * (opp.probability / 100),
          0,
        );

        return {
          stage,
          count: opportunities.length,
          totalAmount,
          weightedAmount,
          opportunities,
        };
      }),
    );

    return {
      pipeline,
      summary: {
        totalValue: pipeline.reduce((sum, p) => sum + p.totalAmount, 0),
        totalWeightedValue: pipeline.reduce((sum, p) => sum + p.weightedAmount, 0),
        totalOpportunities: pipeline.reduce((sum, p) => sum + p.count, 0),
      },
    };
  }

  async getStats() {
    const [total, won, lost, active] = await Promise.all([
      this.prisma.opportunity.count({ where: { deletedAt: null } }),
      this.prisma.opportunity.count({ where: { stage: 'WON', deletedAt: null } }),
      this.prisma.opportunity.count({ where: { stage: 'LOST', deletedAt: null } }),
      this.prisma.opportunity.count({
        where: { stage: { notIn: ['WON', 'LOST'] }, deletedAt: null },
      }),
    ]);

    const wonRevenue = await this.prisma.opportunity.aggregate({
      where: { stage: 'WON', deletedAt: null },
      _sum: { amount: true },
    });

    const pipelineValue = await this.prisma.opportunity.aggregate({
      where: { stage: { notIn: ['WON', 'LOST'] }, deletedAt: null },
      _sum: { amount: true },
    });

    const winRate = total > 0 ? (won / (won + lost)) * 100 : 0;

    return {
      total,
      won,
      lost,
      active,
      totalRevenue: wonRevenue._sum.amount || 0,
      pipelineValue: pipelineValue._sum.amount || 0,
      winRate: Math.round(winRate * 100) / 100,
    };
  }
}
