import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { QueryAuditLogDto } from './dto/query-audit-log.dto';
import { Prisma, AuditAction } from '@prisma/client';

@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: {
    userId?: string;
    action: AuditAction;
    module: string;
    recordId?: string;
    recordLabel?: string;
    oldData?: any;
    newData?: any;
    ipAddress?: string;
    userAgent?: string;
  }) {
    return this.prisma.auditLog.create({
      data: {
        userId: data.userId,
        action: data.action,
        module: data.module,
        recordId: data.recordId,
        recordLabel: data.recordLabel,
        oldData: data.oldData || undefined,
        newData: data.newData || undefined,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
      },
    });
  }

  async findAll(queryDto: QueryAuditLogDto) {
    const { page, limit, search, sortBy, sortOrder, module, action, userId, startDate, endDate } = queryDto;
    const skip = (page - 1) * limit;

    const where: Prisma.AuditLogWhereInput = {};

    if (module) {
      where.module = { contains: module, mode: 'insensitive' };
    }

    if (action) {
      where.action = action as AuditAction;
    }

    if (userId) {
      where.userId = userId;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        where.createdAt.lte = new Date(endDate);
      }
    }

    if (search) {
      where.OR = [
        { module: { contains: search, mode: 'insensitive' } },
        { recordLabel: { contains: search, mode: 'insensitive' } },
      ];
    }

    const allowedSortFields = ['action', 'module', 'createdAt'];
    const actualSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';

    const [logs, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [actualSortBy]: sortOrder },
        include: {
          user: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
        },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      data: logs,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
