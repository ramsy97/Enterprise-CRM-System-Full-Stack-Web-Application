import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { AuditService } from '@/common/services/audit.service';
import { NotificationsService } from '@/notifications/notifications.service';
import { CreateQuotationDto } from './dto/create-quotation.dto';
import { UpdateQuotationDto } from './dto/update-quotation.dto';
import { ApprovalActionDto } from './dto/approval-action.dto';
import { QueryQuotationDto } from './dto/query-quotation.dto';
import { Prisma, QuotationStatus } from '@prisma/client';

const GLOBAL_ACCESS_ROLES = ['SUPER_ADMIN', 'SALES_MANAGER', 'MANAGEMENT'];
export const DISCOUNT_THRESHOLD_SETTING = 'quotation_discount_approval_threshold';

@Injectable()
export class QuotationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly notificationsService: NotificationsService,
  ) {}

  private async generateQuotationNumber(
    tx?: Prisma.TransactionClient,
  ): Promise<string> {
    const client = tx ?? this.prisma;
    const lastQuotation = await client.quotation.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { quotationNumber: true },
    });

    if (!lastQuotation) return 'QUO-000001';
    const lastNumber = parseInt(lastQuotation.quotationNumber.split('-')[1], 10);
    return `QUO-${String(lastNumber + 1).padStart(6, '0')}`;
  }

  /** Configurable discount threshold (percent) above which manager approval is required */
  async getDiscountThreshold(): Promise<number> {
    const setting = await this.prisma.systemSetting.findUnique({
      where: { key: DISCOUNT_THRESHOLD_SETTING },
    });
    const value = setting?.value as { percent?: number } | undefined;
    return typeof value?.percent === 'number' ? value.percent : 10;
  }

  /**
   * Server-side total calculation. Frontend totals are never trusted.
   * Item-level: subtotal = qty*price; discount; tax on (subtotal - discount).
   * Quotation-level discount applies to the pre-tax subtotal.
   */
  private calculateTotals(
    items: { quantity: number; unitPrice: number; taxRate: number; discountPercent: number }[],
    quotationDiscountPercent: number,
  ) {
    let subtotal = 0;
    let taxAmount = 0;

    const calculatedItems = items.map((item) => {
      const itemSubtotal = round2(item.quantity * item.unitPrice);
      const itemDiscountAmount = round2(itemSubtotal * (item.discountPercent / 100));
      const afterItemDiscount = itemSubtotal - itemDiscountAmount;
      const itemTaxAmount = round2(afterItemDiscount * (item.taxRate / 100));
      const itemTotal = round2(afterItemDiscount + itemTaxAmount);

      subtotal += itemSubtotal;
      taxAmount += itemTaxAmount;

      return {
        subtotal: itemSubtotal,
        discountAmount: itemDiscountAmount,
        taxAmount: itemTaxAmount,
        total: itemTotal,
      };
    });

    subtotal = round2(subtotal);
    taxAmount = round2(taxAmount);
    const quotationDiscountAmount = round2(subtotal * (quotationDiscountPercent / 100));
    const grandTotal = round2(subtotal - quotationDiscountAmount + taxAmount);

    return {
      subtotal,
      taxAmount,
      discountPercent: quotationDiscountPercent,
      discountAmount: quotationDiscountAmount,
      grandTotal,
      calculatedItems,
    };
  }

  private async resolveProducts(items: CreateQuotationDto['items']) {
    const products = await Promise.all(
      items.map((item) =>
        this.prisma.product.findUnique({ where: { id: item.productId } }),
      ),
    );
    products.forEach((p, i) => {
      if (!p || !p.isActive) {
        throw new NotFoundException(
          `Product ${items[i].productId} not found or inactive`,
        );
      }
    });
    return products;
  }

  async create(userId: string, createQuotationDto: CreateQuotationDto) {
    if (createQuotationDto.items.length === 0) {
      throw new BadRequestException('At least one item is required');
    }

    const customer = await this.prisma.customer.findUnique({
      where: { id: createQuotationDto.customerId },
    });
    if (!customer || customer.deletedAt) {
      throw new NotFoundException('Customer not found');
    }

    // Business rule: quotations originate from an opportunity
    if (!createQuotationDto.opportunityId) {
      throw new BadRequestException('A quotation must be linked to an opportunity');
    }
    const opportunity = await this.prisma.opportunity.findUnique({
      where: { id: createQuotationDto.opportunityId },
    });
    if (!opportunity || opportunity.deletedAt) {
      throw new NotFoundException('Opportunity not found');
    }
    if (opportunity.customerId !== createQuotationDto.customerId) {
      throw new BadRequestException(
        'Opportunity does not belong to the given customer',
      );
    }
    if (opportunity.stage === 'WON' || opportunity.stage === 'LOST') {
      throw new BadRequestException(
        'Cannot create a quotation for a closed opportunity',
      );
    }

    if (createQuotationDto.contactId) {
      const contact = await this.prisma.contact.findUnique({
        where: { id: createQuotationDto.contactId },
      });
      if (!contact || contact.customerId !== createQuotationDto.customerId) {
        throw new NotFoundException('Contact not found for this customer');
      }
    }

    const products = await this.resolveProducts(createQuotationDto.items);

    const itemsWithTaxRate = createQuotationDto.items.map((item, index) => ({
      quantity: item.quantity,
      unitPrice: products[index].price,
      taxRate: products[index].taxRate,
      discountPercent: item.discountPercent ?? 0,
    }));

    const totals = this.calculateTotals(
      itemsWithTaxRate,
      createQuotationDto.discountPercent ?? 0,
    );

    const quotationNumber = await this.generateQuotationNumber();

    const quotation = await this.prisma.quotation.create({
      data: {
        quotationNumber,
        customerId: createQuotationDto.customerId,
        contactId: createQuotationDto.contactId,
        opportunityId: createQuotationDto.opportunityId,
        ownerId: userId,
        status: QuotationStatus.DRAFT,
        subtotal: totals.subtotal,
        taxAmount: totals.taxAmount,
        discountPercent: totals.discountPercent,
        discountAmount: totals.discountAmount,
        grandTotal: totals.grandTotal,
        validUntil: createQuotationDto.validUntil
          ? new Date(createQuotationDto.validUntil)
          : null,
        paymentTerms: createQuotationDto.paymentTerms,
        notes: createQuotationDto.notes,
        items: {
          create: createQuotationDto.items.map((item, index) => ({
            productId: item.productId,
            description: item.description ?? products[index].name,
            quantity: item.quantity,
            unitPrice: products[index].price,
            taxRate: products[index].taxRate,
            discountPercent: item.discountPercent ?? 0,
            discountAmount: totals.calculatedItems[index].discountAmount,
            subtotal: totals.calculatedItems[index].subtotal,
            taxAmount: totals.calculatedItems[index].taxAmount,
            total: totals.calculatedItems[index].total,
          })),
        },
      },
      include: this.quotationInclude(),
    });

    await this.prisma.timelineItem.create({
      data: {
        type: 'QUOTATION_CREATED',
        title: `Quotation ${quotation.quotationNumber} created`,
        description: `Grand total Rp ${totals.grandTotal.toLocaleString('id-ID')}`,
        module: 'quotations',
        recordId: quotation.id,
        customerId: quotation.customerId,
        opportunityId: quotation.opportunityId,
        quotationId: quotation.id,
      },
    });

    await this.auditService.log({
      userId,
      action: 'CREATE',
      module: 'quotations',
      recordId: quotation.id,
      recordLabel: quotation.quotationNumber,
      newData: quotation as unknown as object,
    });

    return quotation;
  }

  private quotationInclude() {
    return {
      items: { include: { product: true } },
      customer: { select: { id: true, companyName: true, customerCode: true } },
      contact: { select: { id: true, firstName: true, lastName: true, email: true } },
      opportunity: { select: { id: true, name: true, opportunityCode: true } },
      owner: {
        select: { id: true, firstName: true, lastName: true, email: true },
      },
      approvals: {
        include: {
          approver: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      },
    } satisfies Prisma.QuotationInclude;
  }

  async findAll(queryDto: QueryQuotationDto) {
    const {
      page,
      limit,
      search,
      sortBy,
      sortOrder,
      status,
      customerId,
      ownerId,
    } = queryDto;
    const skip = (page - 1) * limit;

    const where: Prisma.QuotationWhereInput = {};
    if (status) where.status = status as QuotationStatus;
    if (customerId) where.customerId = customerId;
    if (ownerId) where.ownerId = ownerId;

    if (search) {
      where.OR = [
        { quotationNumber: { contains: search, mode: 'insensitive' } },
        { notes: { contains: search, mode: 'insensitive' } },
      ];
    }

    const allowedSortFields = [
      'quotationNumber',
      'grandTotal',
      'status',
      'createdAt',
      'updatedAt',
    ];
    const actualSortBy = allowedSortFields.includes(sortBy)
      ? sortBy
      : 'createdAt';

    const [quotations, total] = await Promise.all([
      this.prisma.quotation.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [actualSortBy]: sortOrder },
        include: {
          customer: { select: { id: true, companyName: true } },
          owner: { select: { id: true, firstName: true, lastName: true } },
          _count: { select: { items: true } },
        },
      }),
      this.prisma.quotation.count({ where }),
    ]);

    return {
      data: quotations,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const quotation = await this.prisma.quotation.findUnique({
      where: { id },
      include: this.quotationInclude(),
    });

    if (!quotation) throw new NotFoundException('Quotation not found');

    return quotation;
  }

  async update(id: string, updateQuotationDto: UpdateQuotationDto, userId: string) {
    const existing = await this.prisma.quotation.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!existing) throw new NotFoundException('Quotation not found');

    // Business rule: only DRAFT or REJECTED quotations can be edited
    if (existing.status !== 'DRAFT' && existing.status !== 'REJECTED') {
      throw new BadRequestException(
        'Only draft or rejected quotations can be edited',
      );
    }

    const isOwner = existing.ownerId === userId;
    if (!isOwner && !GLOBAL_ACCESS_ROLES.includes(await this.roleOf(userId))) {
      throw new ForbiddenException('You can only edit your own quotations');
    }

    const data: Prisma.QuotationUpdateInput = {};

    let itemsPayload = updateQuotationDto.items?.length
      ? updateQuotationDto.items.map((i) => ({
          productId: i.productId!,
          description: i.description,
          quantity: i.quantity ?? 1,
          unitPrice: i.unitPrice ?? 0,
          discountPercent: i.discountPercent ?? 0,
        }))
      : undefined;

    if (itemsPayload) {
      const products = await Promise.all(
        itemsPayload.map((item) =>
          this.prisma.product.findUnique({ where: { id: item.productId } }),
        ),
      );
      products.forEach((p, i) => {
        if (!p) throw new NotFoundException(`Product ${itemsPayload![i].productId} not found`);
      });

      const totals = this.calculateTotals(
        itemsPayload.map((item, i) => ({
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          taxRate: products[i]!.taxRate,
          discountPercent: item.discountPercent,
        })),
        updateQuotationDto.discountPercent ?? existing.discountPercent,
      );

      data.subtotal = totals.subtotal;
      data.taxAmount = totals.taxAmount;
      data.discountPercent = totals.discountPercent;
      data.discountAmount = totals.discountAmount;
      data.grandTotal = totals.grandTotal;

      await this.prisma.$transaction(async (tx) => {
        await tx.quotationItem.deleteMany({ where: { quotationId: id } });
        await tx.quotation.update({
          where: { id },
          data: {
            subtotal: totals.subtotal,
            taxAmount: totals.taxAmount,
            discountPercent: totals.discountPercent,
            discountAmount: totals.discountAmount,
            grandTotal: totals.grandTotal,
            items: {
              create: itemsPayload!.map((item, i) => ({
                productId: item.productId,
                description: item.description ?? products[i]!.name,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                taxRate: products[i]!.taxRate,
                discountPercent: item.discountPercent,
                discountAmount: totals.calculatedItems[i].discountAmount,
                subtotal: totals.calculatedItems[i].subtotal,
                taxAmount: totals.calculatedItems[i].taxAmount,
                total: totals.calculatedItems[i].total,
              })),
            },
          },
        });
      });
    } else if (
      updateQuotationDto.discountPercent !== undefined &&
      updateQuotationDto.discountPercent !== existing.discountPercent
    ) {
      // Recalculate with existing items and new quotation-level discount
      const totals = this.calculateTotals(
        existing.items.map((item) => ({
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          taxRate: item.taxRate,
          discountPercent: item.discountPercent,
        })),
        updateQuotationDto.discountPercent,
      );
      data.subtotal = totals.subtotal;
      data.taxAmount = totals.taxAmount;
      data.discountPercent = totals.discountPercent;
      data.discountAmount = totals.discountAmount;
      data.grandTotal = totals.grandTotal;
    }

    if (updateQuotationDto.contactId !== undefined) {
      data.contact = updateQuotationDto.contactId
        ? { connect: { id: updateQuotationDto.contactId } }
        : { disconnect: true };
    }
    if (updateQuotationDto.opportunityId !== undefined) {
      data.opportunity = updateQuotationDto.opportunityId
        ? { connect: { id: updateQuotationDto.opportunityId } }
        : { disconnect: true };
    }
    if (updateQuotationDto.validUntil !== undefined) {
      data.validUntil = updateQuotationDto.validUntil
        ? new Date(updateQuotationDto.validUntil)
        : null;
    }
    if (updateQuotationDto.paymentTerms !== undefined)
      data.paymentTerms = updateQuotationDto.paymentTerms;
    if (updateQuotationDto.notes !== undefined)
      data.notes = updateQuotationDto.notes;

    const updated = await this.prisma.quotation.update({
      where: { id },
      data,
      include: this.quotationInclude(),
    });

    await this.auditService.log({
      userId,
      action: 'UPDATE',
      module: 'quotations',
      recordId: updated.id,
      recordLabel: updated.quotationNumber,
      oldData: existing as unknown as object,
      newData: updated as unknown as object,
    });

    return updated;
  }

  private async roleOf(userId: string): Promise<string> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: { select: { name: true } } },
    });
    return user?.role.name ?? '';
  }

  /**
   * Submit workflow:
   *  - discount <= threshold  -> auto-APPROVED (system approval recorded)
   *  - discount > threshold   -> PENDING_APPROVAL, approvers notified
   */
  async submitForApproval(id: string, userId: string) {
    const quotation = await this.prisma.quotation.findUnique({
      where: { id },
      include: { opportunity: true },
    });

    if (!quotation) throw new NotFoundException('Quotation not found');

    if (quotation.status !== 'DRAFT' && quotation.status !== 'REJECTED') {
      throw new BadRequestException(
        'Only draft or rejected quotations can be submitted for approval',
      );
    }

    const threshold = await this.getDiscountThreshold();
    const needsApproval = quotation.discountPercent > threshold;

    const updated = await this.prisma.$transaction(async (tx) => {
      if (needsApproval) {
        const q = await tx.quotation.update({
          where: { id },
          data: { status: QuotationStatus.PENDING_APPROVAL },
        });
        await tx.quotationApproval.create({
          data: { quotationId: id, status: 'PENDING' },
        });
        return q;
      }

      // Auto-approve within threshold
      const q = await tx.quotation.update({
        where: { id },
        data: { status: QuotationStatus.APPROVED },
      });
      await tx.quotationApproval.create({
        data: {
          quotationId: id,
          status: 'APPROVED',
          comments: `Auto-approved: discount ${quotation.discountPercent}% within ${threshold}% limit`,
          approvedAt: new Date(),
        },
      });
      return q;
    });

    await this.prisma.timelineItem.create({
      data: {
        type: 'QUOTATION_SUBMITTED',
        title: needsApproval
          ? `Quotation ${quotation.quotationNumber} submitted for approval`
          : `Quotation ${quotation.quotationNumber} approved automatically`,
        description: `Discount ${quotation.discountPercent}% (threshold ${threshold}%)`,
        module: 'quotations',
        recordId: quotation.id,
        customerId: quotation.customerId,
        quotationId: quotation.id,
      },
    });

    await this.auditService.log({
      userId,
      action: 'STATUS_CHANGE',
      module: 'quotations',
      recordId: quotation.id,
      recordLabel: quotation.quotationNumber,
      oldData: { status: quotation.status },
      newData: { status: updated.status },
    });

    if (needsApproval) {
      const approvers = await this.prisma.user.findMany({
        where: {
          isActive: true,
          role: { name: { in: ['SALES_MANAGER', 'SUPER_ADMIN'] } },
        },
        select: { id: true },
      });
      await this.notificationsService.notifyQuotationApprovalRequested(
        approvers.map((a) => a.id),
        quotation,
      );
    } else {
      await this.notificationsService.notifyQuotationApproval(userId, quotation);
    }

    return updated;
  }

  async approve(id: string, userId: string, approvalActionDto: ApprovalActionDto) {
    const quotation = await this.prisma.quotation.findUnique({
      where: { id },
      include: { approvals: true },
    });

    if (!quotation) throw new NotFoundException('Quotation not found');

    if (quotation.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException('Quotation is not pending approval');
    }

    if (quotation.ownerId === userId) {
      const role = await this.roleOf(userId);
      if (!['SUPER_ADMIN'].includes(role)) {
        throw new ForbiddenException('You cannot approve your own quotation');
      }
    }

    const pendingApproval = quotation.approvals.find((a) => a.status === 'PENDING');
    if (!pendingApproval) {
      throw new BadRequestException('No pending approval found');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.quotationApproval.update({
        where: { id: pendingApproval.id },
        data: {
          approverId: userId,
          status: 'APPROVED',
          comments: approvalActionDto.comments,
          approvedAt: new Date(),
        },
      });

      return tx.quotation.update({
        where: { id },
        data: { status: QuotationStatus.APPROVED },
      });
    });

    await this.prisma.timelineItem.create({
      data: {
        type: 'QUOTATION_APPROVED',
        title: `Quotation ${quotation.quotationNumber} approved`,
        description: approvalActionDto.comments,
        module: 'quotations',
        recordId: quotation.id,
        customerId: quotation.customerId,
        quotationId: quotation.id,
      },
    });

    await this.auditService.log({
      userId,
      action: 'APPROVE',
      module: 'quotations',
      recordId: quotation.id,
      recordLabel: quotation.quotationNumber,
      newData: { status: 'APPROVED', comments: approvalActionDto.comments },
    });

    if (quotation.ownerId) {
      await this.notificationsService.notifyQuotationApproval(
        quotation.ownerId,
        quotation,
      );
    }

    return updated;
  }

  async reject(id: string, userId: string, approvalActionDto: ApprovalActionDto) {
    const quotation = await this.prisma.quotation.findUnique({
      where: { id },
      include: { approvals: true },
    });

    if (!quotation) throw new NotFoundException('Quotation not found');

    if (quotation.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException('Quotation is not pending approval');
    }

    const pendingApproval = quotation.approvals.find((a) => a.status === 'PENDING');
    if (!pendingApproval) {
      throw new BadRequestException('No pending approval found');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.quotationApproval.update({
        where: { id: pendingApproval.id },
        data: {
          approverId: userId,
          status: 'REJECTED',
          comments: approvalActionDto.comments,
          rejectedAt: new Date(),
        },
      });

      return tx.quotation.update({
        where: { id },
        data: { status: QuotationStatus.REJECTED },
      });
    });

    await this.prisma.timelineItem.create({
      data: {
        type: 'QUOTATION_REJECTED',
        title: `Quotation ${quotation.quotationNumber} rejected`,
        description: approvalActionDto.comments,
        module: 'quotations',
        recordId: quotation.id,
        customerId: quotation.customerId,
        quotationId: quotation.id,
      },
    });

    await this.auditService.log({
      userId,
      action: 'REJECT',
      module: 'quotations',
      recordId: quotation.id,
      recordLabel: quotation.quotationNumber,
      newData: { status: 'REJECTED', comments: approvalActionDto.comments },
    });

    if (quotation.ownerId) {
      await this.notificationsService.notifyQuotationRejection(
        quotation.ownerId,
        quotation,
        approvalActionDto.comments,
      );
    }

    return updated;
  }

  async send(id: string, userId: string) {
    const quotation = await this.prisma.quotation.findUnique({ where: { id } });
    if (!quotation) throw new NotFoundException('Quotation not found');
    if (quotation.status !== 'APPROVED') {
      throw new BadRequestException('Only approved quotations can be sent');
    }

    const updated = await this.prisma.quotation.update({
      where: { id },
      data: { status: QuotationStatus.SENT },
      include: this.quotationInclude(),
    });

    await this.prisma.timelineItem.create({
      data: {
        type: 'QUOTATION_SENT',
        title: `Quotation ${quotation.quotationNumber} sent to customer`,
        module: 'quotations',
        recordId: quotation.id,
        customerId: quotation.customerId,
        quotationId: quotation.id,
      },
    });

    await this.auditService.log({
      userId,
      action: 'STATUS_CHANGE',
      module: 'quotations',
      recordId: quotation.id,
      recordLabel: quotation.quotationNumber,
      oldData: { status: quotation.status },
      newData: { status: 'SENT' },
    });

    return updated;
  }

  async accept(id: string, userId: string) {
    const quotation = await this.prisma.quotation.findUnique({ where: { id } });
    if (!quotation) throw new NotFoundException('Quotation not found');
    if (quotation.status !== 'SENT') {
      throw new BadRequestException('Only sent quotations can be accepted');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const q = await tx.quotation.update({
        where: { id },
        data: { status: QuotationStatus.ACCEPTED },
      });

      // Accepted quotation advances the linked opportunity to NEGOTIATION
      if (q.opportunityId) {
        const opp = await tx.opportunity.findUnique({
          where: { id: q.opportunityId },
        });
        if (
          opp &&
          !['WON', 'LOST'].includes(opp.stage) &&
          opp.stage !== 'NEGOTIATION'
        ) {
          await tx.opportunity.update({
            where: { id: opp.id },
            data: { stage: 'NEGOTIATION' },
          });
          await tx.opportunityStageHistory.create({
            data: {
              opportunityId: opp.id,
              fromStage: opp.stage,
              toStage: 'NEGOTIATION',
              changedById: userId,
              notes: `Quotation ${q.quotationNumber} accepted by customer`,
            },
          });
        }
      }

      return q;
    });

    await this.prisma.timelineItem.create({
      data: {
        type: 'QUOTATION_ACCEPTED',
        title: `Quotation ${quotation.quotationNumber} accepted by customer`,
        module: 'quotations',
        recordId: quotation.id,
        customerId: quotation.customerId,
        quotationId: quotation.id,
      },
    });

    await this.auditService.log({
      userId,
      action: 'STATUS_CHANGE',
      module: 'quotations',
      recordId: quotation.id,
      recordLabel: quotation.quotationNumber,
      oldData: { status: quotation.status },
      newData: { status: 'ACCEPTED' },
    });

    return updated;
  }

  async cancel(id: string, userId: string, reason?: string) {
    const quotation = await this.prisma.quotation.findUnique({ where: { id } });
    if (!quotation) throw new NotFoundException('Quotation not found');
    const cancellable: QuotationStatus[] = [
      QuotationStatus.DRAFT,
      QuotationStatus.APPROVED,
      QuotationStatus.SENT,
      QuotationStatus.REJECTED,
    ];
    if (!cancellable.includes(quotation.status)) {
      throw new BadRequestException(
        'Only draft, approved, sent or rejected quotations can be cancelled',
      );
    }

    const updated = await this.prisma.quotation.update({
      where: { id },
      data: {
        status: QuotationStatus.CANCELLED,
        notes: reason
          ? `${quotation.notes ? quotation.notes + '\n' : ''}[Cancelled] ${reason}`
          : quotation.notes,
      },
      include: this.quotationInclude(),
    });

    await this.auditService.log({
      userId,
      action: 'STATUS_CHANGE',
      module: 'quotations',
      recordId: quotation.id,
      recordLabel: quotation.quotationNumber,
      oldData: { status: quotation.status },
      newData: { status: 'CANCELLED', reason },
    });

    return updated;
  }

  /** Expire quotations whose validUntil has passed. Called by scheduler. */
  async expireOverdue() {
    const result = await this.prisma.quotation.updateMany({
      where: {
        status: { in: [QuotationStatus.SENT, QuotationStatus.APPROVED, QuotationStatus.PENDING_APPROVAL] },
        validUntil: { lt: new Date() },
      },
      data: { status: QuotationStatus.EXPIRED },
    });
    return result.count;
  }
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
