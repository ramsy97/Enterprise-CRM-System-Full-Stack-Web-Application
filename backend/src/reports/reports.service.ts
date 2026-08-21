import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';

interface DateRange {
  startDate?: string;
  endDate?: string;
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  private getDateFilter(startDate?: string, endDate?: string) {
    const filter: any = {};
    if (startDate || endDate) {
      filter.gte = startDate ? new Date(startDate) : undefined;
      filter.lte = endDate ? new Date(endDate) : undefined;
    }
    return Object.keys(filter).length > 0 ? filter : undefined;
  }

  async getSalesReport(dateRange: DateRange) {
    const { startDate, endDate } = dateRange;
    const createdAtFilter = this.getDateFilter(startDate, endDate);

    const where: any = { deletedAt: null, stage: 'WON' };
    if (createdAtFilter) {
      where.wonAt = createdAtFilter;
    }

    const [totalRevenue, dealsWon, avgDealSize, byStage] = await Promise.all([
      this.prisma.opportunity.aggregate({
        where,
        _sum: { amount: true },
        _avg: { amount: true },
      }),
      this.prisma.opportunity.count({ where }),
      this.prisma.opportunity.aggregate({
        where,
        _avg: { amount: true },
      }),
      this.prisma.opportunity.groupBy({
        by: ['stage'],
        where: { deletedAt: null, ...(createdAtFilter ? { createdAt: createdAtFilter } : {}) },
        _sum: { amount: true },
        _count: { id: true },
      }),
    ]);

    const dateConditions = createdAtFilter
      ? Prisma.sql`AND "wonAt" >= ${
          startDate ? new Date(startDate) : new Date('2000-01-01')
        } AND "wonAt" <= ${endDate ? new Date(endDate) : new Date()}`
      : Prisma.empty;

    const monthlyRevenue = await this.prisma.$queryRaw<
      Array<{ month: Date; revenue: number; deals: number }>
    >`
      SELECT
        DATE_TRUNC('month', "wonAt") as month,
        SUM(amount)::float as revenue,
        COUNT(*)::int as deals
      FROM "Opportunity"
      WHERE stage = 'WON'
        AND "deletedAt" IS NULL
        ${dateConditions}
      GROUP BY DATE_TRUNC('month', "wonAt")
      ORDER BY month DESC
      LIMIT 12
    `;

    return {
      summary: {
        totalRevenue: totalRevenue._sum.amount || 0,
        dealsWon,
        avgDealSize: avgDealSize._avg.amount || 0,
      },
      byStage,
      monthlyRevenue,
    };
  }

  async getCustomersReport(dateRange: DateRange) {
    const { startDate, endDate } = dateRange;
    const createdAtFilter = this.getDateFilter(startDate, endDate);

    const where: any = { deletedAt: null };
    if (createdAtFilter) {
      where.createdAt = createdAtFilter;
    }

    const [total, byStatus, byIndustry, byType] = await Promise.all([
      this.prisma.customer.count({ where }),
      this.prisma.customer.groupBy({
        by: ['status'],
        where: { deletedAt: null },
        _count: { id: true },
      }),
      this.prisma.customer.groupBy({
        by: ['industry'],
        where: { deletedAt: null, industry: { not: null } },
        _count: { id: true },
      }),
      this.prisma.customer.groupBy({
        by: ['customerType'],
        where: { deletedAt: null },
        _count: { id: true },
        _sum: { revenue: true },
      }),
    ]);

    const newCustomers = createdAtFilter
      ? await this.prisma.customer.count({ where })
      : await this.prisma.customer.count({
          where: {
            createdAt: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) },
            deletedAt: null,
          },
        });

    return {
      summary: {
        total,
        newCustomers,
      },
      byStatus,
      byIndustry,
      byType,
    };
  }

  async getLeadsReport(dateRange: DateRange) {
    const { startDate, endDate } = dateRange;
    const createdAtFilter = this.getDateFilter(startDate, endDate);

    const where: any = { deletedAt: null };
    if (createdAtFilter) {
      where.createdAt = createdAtFilter;
    }

    const [total, byStatus, bySource, byScore] = await Promise.all([
      this.prisma.lead.count({ where }),
      this.prisma.lead.groupBy({
        by: ['status'],
        where: { deletedAt: null },
        _count: { id: true },
      }),
      this.prisma.lead.groupBy({
        by: ['sourceId'],
        where: { deletedAt: null, sourceId: { not: null } },
        _count: { id: true },
      }),
      this.prisma.lead.groupBy({
        by: ['scoreCategory'],
        where: { deletedAt: null },
        _count: { id: true },
      }),
    ]);

    const converted = await this.prisma.lead.count({
      where: { status: 'CONVERTED', deletedAt: null },
    });

    const conversionRate = total > 0 ? (converted / total) * 100 : 0;

    const avgScore = await this.prisma.lead.aggregate({
      where: { deletedAt: null },
      _avg: { score: true },
    });

    return {
      summary: {
        total,
        converted,
        conversionRate: Math.round(conversionRate * 100) / 100,
        avgScore: avgScore._avg.score || 0,
      },
      byStatus,
      bySource,
      byScore,
    };
  }

  async getMarketingReport(_dateRange: DateRange) {
    const [totalCampaigns, byStatus, campaignPerformance] = await Promise.all([
      this.prisma.campaign.count(),
      this.prisma.campaign.groupBy({
        by: ['status'],
        _count: { id: true },
        _sum: { budget: true },
      }),
      this.prisma.campaign.findMany({
        include: {
          _count: { select: { leads: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);

    const campaignLeadStats = await Promise.all(
      campaignPerformance.map(async (campaign) => {
        const convertedLeads = await this.prisma.lead.count({
          where: { campaignId: campaign.id, status: 'CONVERTED' },
        });
        const totalLeads = campaign._count.leads;
        const conversionRate = totalLeads > 0 ? (convertedLeads / totalLeads) * 100 : 0;

        return {
          id: campaign.id,
          name: campaign.name,
          type: campaign.type,
          status: campaign.status,
          budget: campaign.budget,
          totalLeads,
          convertedLeads,
          conversionRate: Math.round(conversionRate * 100) / 100,
        };
      }),
    );

    return {
      summary: {
        totalCampaigns,
      },
      byStatus,
      campaignPerformance: campaignLeadStats,
    };
  }

  async getSupportReport(_dateRange: DateRange) {
    const [total, byStatus, byPriority, bySlaStatus] = await Promise.all([
      this.prisma.ticket.count(),
      this.prisma.ticket.groupBy({
        by: ['status'],
        _count: { id: true },
      }),
      this.prisma.ticket.groupBy({
        by: ['priority'],
        _count: { id: true },
      }),
      this.prisma.ticket.groupBy({
        by: ['slaStatus'],
        _count: { id: true },
      }),
    ]);

    const resolvedTickets = await this.prisma.ticket.findMany({
      where: { resolvedAt: { not: null } },
      select: { createdAt: true, resolvedAt: true },
    });

    const avgResolutionTime = resolvedTickets.length > 0
      ? resolvedTickets.reduce((sum, t) => {
          const diff = new Date(t.resolvedAt!).getTime() - new Date(t.createdAt).getTime();
          return sum + diff;
        }, 0) / resolvedTickets.length / (1000 * 60 * 60)
      : 0;

    return {
      summary: {
        total,
        resolved: resolvedTickets.length,
        avgResolutionHours: Math.round(avgResolutionTime * 100) / 100,
      },
      byStatus,
      byPriority,
      bySlaStatus,
    };
  }
}
