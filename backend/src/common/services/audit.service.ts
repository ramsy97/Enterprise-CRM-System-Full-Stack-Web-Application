import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditAction } from '@prisma/client';

export interface AuditLogInput {
  userId?: string | null;
  action: AuditAction;
  module: string;
  recordId?: string | null;
  recordLabel?: string | null;
  oldData?: unknown;
  newData?: unknown;
  ipAddress?: string | null;
  userAgent?: string | null;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async log(input: AuditLogInput): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          userId: input.userId ?? null,
          action: input.action,
          module: input.module,
          recordId: input.recordId ?? null,
          recordLabel: input.recordLabel ?? null,
          oldData: input.oldData === undefined ? undefined : (input.oldData as object),
          newData: input.newData === undefined ? undefined : (input.newData as object),
          ipAddress: input.ipAddress ?? null,
          userAgent: input.userAgent ?? null,
        },
      });
    } catch (error) {
      // Audit logging must never break the business flow
      this.logger.error(`Failed to write audit log: ${error}`);
    }
  }
}
