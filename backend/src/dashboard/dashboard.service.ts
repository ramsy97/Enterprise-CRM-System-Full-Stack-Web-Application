import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboardData(userId: string, userRole: string) {
    switch (userRole) {
      case 'SALES':
      case 'SALES_MANAGER':
        return this.getSalesDashboard(userId);
      case 'MARKETING':
        return this.getMarketingDashboard(userId);
      case 'CUSTOMER_SERVICE':
        return this.getCustomerServiceDashboard(userId);
      case 'MANAGEMENT':
      case 'SUPER_ADMIN':
        return this.getManagementDashboard(userId);
      default:
        return this.getSalesDashboard(userId);
    }
  }

  private async getSalesDashboard(userId: string) {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [wonDeals, pipelineOpportunities, totalRevenue, recentActivities, upcomingTasks] =
      await Promise.all([
        this.prisma.opportunity.findMany({
          where: {
            ownerId: userId,
            stage: 'WON',
            wonAt: { gte: startOfMonth },
            deletedAt: null,
          },
          select: { id: true, name: true, amount: true, wonAt: true },
        }),
        this.prisma.opportunity.findMany({
          where: {
            ownerId: userId,
            stage: { notIn: ['WON', 'LOST'] },
            deletedAt: null,
          },
          select: { id: true, name: true, amount: true, probability: true, stage: true },
        }),
        this.prisma.opportunity.aggregate({
          where: {
            ownerId: userId,
            stage: 'WON',
            deletedAt: null,
          },
          _sum: { amount: true },
        }),
        this.prisma.activity.findMany({
          where: { assignedToId: userId },
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: {
            id: true,
            type: true,
            subject: true,
            status: true,
            dueDate: true,
            createdAt: true,
          },
        }),
        this.prisma.activity.findMany({
          where: {
            assignedToId: userId,
            status: { in: ['PENDING', 'IN_PROGRESS'] },
            dueDate: { gte: now },
          },
          orderBy: { dueDate: 'asc' },
          take: 10,
          select: {
            id: true,
            type: true,
            subject: true,
            status: true,
            dueDate: true,
          },
        }),
      ]);

    const wonDealCount = wonDeals.length;
    const wonDealValue = wonDeals.reduce((sum, d) => sum + d.amount, 0);
    const pipelineValue = pipelineOpportunities.reduce((sum, o) => sum + o.amount, 0);
    const weightedPipeline = pipelineOpportunities.reduce(
      (sum, o) => sum + o.amount * (o.probability / 100),
      0,
    );

    const totalOpps = await this.prisma.opportunity.count({
      where: { ownerId: userId, deletedAt: null },
    });
    const convertedOpps = await this.prisma.opportunity.count({
      where: { ownerId: userId, stage: 'WON', deletedAt: null },
    });
    const conversionRate = totalOpps > 0 ? (convertedOpps / totalOpps) * 100 : 0;

    return {
      type: 'sales',
      metrics: {
        totalRevenue: totalRevenue._sum.amount || 0,
        monthlyRevenue: wonDealValue,
        wonDeals: wonDealCount,
        pipelineValue,
        weightedPipelineValue: weightedPipeline,
        conversionRate: Math.round(conversionRate * 100) / 100,
      },
      wonDeals,
      pipelineOpportunities,
      recentActivities,
      upcomingTasks,
    };
  }

  private async getMarketingDashboard(_userId: string) {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [totalCampaigns, activeCampaigns, totalLeads, qualifiedLeads, convertedLeads] =
      await Promise.all([
        this.prisma.campaign.count(),
        this.prisma.campaign.count({ where: { status: 'ACTIVE' } }),
        this.prisma.lead.count({ where: { deletedAt: null } }),
        this.prisma.lead.count({ where: { status: 'QUALIFIED', deletedAt: null } }),
        this.prisma.lead.count({ where: { status: 'CONVERTED', deletedAt: null } }),
      ]);

    const monthlyLeads = await this.prisma.lead.count({
      where: { createdAt: { gte: startOfMonth }, deletedAt: null },
    });

    const conversionRate = totalLeads > 0 ? (convertedLeads / totalLeads) * 100 : 0;

    const campaignStats = await this.prisma.campaign.findMany({
      where: { status: 'ACTIVE' },
      include: {
        _count: { select: { leads: true } },
      },
      take: 10,
    });

    return {
      type: 'marketing',
      metrics: {
        totalCampaigns,
        activeCampaigns,
        totalLeads,
        qualifiedLeads,
        convertedLeads,
        monthlyLeads,
        conversionRate: Math.round(conversionRate * 100) / 100,
      },
      campaignStats,
    };
  }

  private async getCustomerServiceDashboard(userId: string) {
    const [open, assigned, inProgress, waitingCustomer, resolved, closed, breached] =
      await Promise.all([
        this.prisma.ticket.count({ where: { status: 'OPEN' } }),
        this.prisma.ticket.count({ where: { status: 'ASSIGNED' } }),
        this.prisma.ticket.count({ where: { status: 'IN_PROGRESS' } }),
        this.prisma.ticket.count({ where: { status: 'WAITING_CUSTOMER' } }),
        this.prisma.ticket.count({ where: { status: 'RESOLVED' } }),
        this.prisma.ticket.count({ where: { status: 'CLOSED' } }),
        this.prisma.ticket.count({
          where: {
            slaStatus: 'BREACHED',
            status: { notIn: ['RESOLVED', 'CLOSED'] },
          },
        }),
      ]);

    const resolvedTickets = await this.prisma.ticket.findMany({
      where: { resolvedAt: { not: null } },
      select: { createdAt: true, resolvedAt: true },
      orderBy: { resolvedAt: 'desc' },
      take: 100,
    });

    const avgResolutionTime = resolvedTickets.length > 0
      ? resolvedTickets.reduce((sum, t) => {
          const diff = new Date(t.resolvedAt!).getTime() - new Date(t.createdAt).getTime();
          return sum + diff;
        }, 0) / resolvedTickets.length / (1000 * 60 * 60)
      : 0;

    const myAssignedTickets = await this.prisma.ticket.findMany({
      where: {
        assignedToId: userId,
        status: { notIn: ['RESOLVED', 'CLOSED'] },
      },
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
      take: 10,
      include: {
        customer: { select: { id: true, companyName: true } },
      },
    });

    return {
      type: 'customer_service',
      metrics: {
        open: open + assigned,
        inProgress,
        waitingCustomer,
        resolved,
        closed,
        breached,
        avgResolutionHours: Math.round(avgResolutionTime * 100) / 100,
      },
      myAssignedTickets,
    };
  }

  private async getManagementDashboard(_userId: string) {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalCustomers,
      newCustomersThisMonth,
      activeOpportunities,
      totalRevenue,
      monthlyWonRevenue,
      totalLeads,
      convertedLeads,
      openTickets,
      breachedTickets,
      topPerformers,
    ] = await Promise.all([
      this.prisma.customer.count({ where: { deletedAt: null } }),
      this.prisma.customer.count({
        where: { createdAt: { gte: startOfMonth }, deletedAt: null },
      }),
      this.prisma.opportunity.count({
        where: { stage: { notIn: ['WON', 'LOST'] }, deletedAt: null },
      }),
      this.prisma.opportunity.aggregate({
        where: { stage: 'WON', deletedAt: null },
        _sum: { amount: true },
      }),
      this.prisma.opportunity.aggregate({
        where: { stage: 'WON', wonAt: { gte: startOfMonth }, deletedAt: null },
        _sum: { amount: true },
      }),
      this.prisma.lead.count({ where: { deletedAt: null } }),
      this.prisma.lead.count({ where: { status: 'CONVERTED', deletedAt: null } }),
      this.prisma.ticket.count({
        where: { status: { notIn: ['RESOLVED', 'CLOSED'] } },
      }),
      this.prisma.ticket.count({
        where: {
          slaStatus: 'BREACHED',
          status: { notIn: ['RESOLVED', 'CLOSED'] },
        },
      }),
      this.prisma.opportunity.groupBy({
        by: ['ownerId'],
        where: { stage: 'WON', deletedAt: null },
        _sum: { amount: true },
        _count: { id: true },
        orderBy: { _sum: { amount: 'desc' } },
        take: 5,
      }),
    ]);

    const conversionRate = totalLeads > 0 ? (convertedLeads / totalLeads) * 100 : 0;

    const activeCustomers = await this.prisma.customer.count({
      where: { status: 'ACTIVE', deletedAt: null },
    });
    const totalCustomersCount = totalCustomers;
    const retentionRate = totalCustomersCount > 0 ? (activeCustomers / totalCustomersCount) * 100 : 0;

    const topPerformerDetails = await Promise.all(
      topPerformers.map(async (p) => {
        const user = await this.prisma.user.findUnique({
          where: { id: p.ownerId! },
          select: { id: true, firstName: true, lastName: true, email: true },
        });
        return {
          user,
          totalRevenue: p._sum.amount || 0,
          dealsWon: p._count.id,
        };
      }),
    );

    return {
      type: 'management',
      metrics: {
        totalRevenue: totalRevenue._sum.amount || 0,
        monthlyRevenue: monthlyWonRevenue._sum.amount || 0,
        totalCustomers,
        newCustomersThisMonth,
        activeOpportunities,
        conversionRate: Math.round(conversionRate * 100) / 100,
        retentionRate: Math.round(retentionRate * 100) / 100,
        openTickets,
        breachedTickets,
      },
      topPerformers: topPerformerDetails,
    };
  }
}
