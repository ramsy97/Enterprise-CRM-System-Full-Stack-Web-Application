import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { QueryCampaignDto } from './dto/query-campaign.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class CampaignsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createCampaignDto: CreateCampaignDto) {
    return this.prisma.campaign.create({
      data: {
        name: createCampaignDto.name,
        type: createCampaignDto.type,
        description: createCampaignDto.description,
        budget: createCampaignDto.budget,
        startDate: createCampaignDto.startDate ? new Date(createCampaignDto.startDate) : null,
        endDate: createCampaignDto.endDate ? new Date(createCampaignDto.endDate) : null,
        target: createCampaignDto.target,
      },
    });
  }

  async findAll(queryDto: QueryCampaignDto) {
    const { page, limit, search, sortBy, sortOrder, status, type } = queryDto;
    const skip = (page - 1) * limit;

    const where: Prisma.CampaignWhereInput = {};

    if (status) where.status = status;
    if (type) where.type = type;

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const allowedSortFields = ['name', 'type', 'status', 'budget', 'startDate', 'createdAt'];
    const actualSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';

    const [campaigns, total] = await Promise.all([
      this.prisma.campaign.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [actualSortBy]: sortOrder },
        include: {
          _count: { select: { leads: true } },
        },
      }),
      this.prisma.campaign.count({ where }),
    ]);

    return {
      data: campaigns,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id },
      include: {
        leads: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: {
            id: true,
            firstName: true,
            lastName: true,
            company: true,
            status: true,
            score: true,
          },
        },
        _count: { select: { leads: true } },
      },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return campaign;
  }

  async update(id: string, updateCampaignDto: UpdateCampaignDto) {
    const existing = await this.prisma.campaign.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundException('Campaign not found');
    }

    const data: Prisma.CampaignUpdateInput = {};

    if (updateCampaignDto.name) data.name = updateCampaignDto.name;
    if (updateCampaignDto.type) data.type = updateCampaignDto.type;
    if (updateCampaignDto.description !== undefined) data.description = updateCampaignDto.description;
    if (updateCampaignDto.budget !== undefined) data.budget = updateCampaignDto.budget;
    if (updateCampaignDto.startDate !== undefined) {
      data.startDate = updateCampaignDto.startDate ? new Date(updateCampaignDto.startDate) : null;
    }
    if (updateCampaignDto.endDate !== undefined) {
      data.endDate = updateCampaignDto.endDate ? new Date(updateCampaignDto.endDate) : null;
    }
    if (updateCampaignDto.target !== undefined) data.target = updateCampaignDto.target;
    if ((updateCampaignDto as any).status) data.status = (updateCampaignDto as any).status;

    return this.prisma.campaign.update({
      where: { id },
      data,
      include: {
        _count: { select: { leads: true } },
      },
    });
  }

  async remove(id: string) {
    const campaign = await this.prisma.campaign.findUnique({ where: { id } });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    await this.prisma.campaign.delete({ where: { id } });

    return { message: 'Campaign deleted successfully' };
  }

  async getStats(id: string) {
    const campaign = await this.prisma.campaign.findUnique({ where: { id } });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    const [totalLeads, convertedLeads, qualifiedLeads] = await Promise.all([
      this.prisma.lead.count({ where: { campaignId: id } }),
      this.prisma.lead.count({ where: { campaignId: id, status: 'CONVERTED' } }),
      this.prisma.lead.count({ where: { campaignId: id, status: 'QUALIFIED' } }),
    ]);

    const conversionRate = totalLeads > 0 ? (convertedLeads / totalLeads) * 100 : 0;

    return {
      campaignId: id,
      totalLeads,
      convertedLeads,
      qualifiedLeads,
      conversionRate: Math.round(conversionRate * 100) / 100,
      budget: campaign.budget,
    };
  }
}
