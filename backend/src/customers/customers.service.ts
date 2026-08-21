import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { QueryCustomerDto } from './dto/query-customer.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  private async generateCustomerCode(): Promise<string> {
    const lastCustomer = await this.prisma.customer.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { customerCode: true },
    });

    if (!lastCustomer) {
      return 'CUS-000001';
    }

    const lastNumber = parseInt(lastCustomer.customerCode.split('-')[1], 10);
    const nextNumber = lastNumber + 1;
    return `CUS-${String(nextNumber).padStart(6, '0')}`;
  }

  async create(createCustomerDto: CreateCustomerDto) {
    const customerCode = await this.generateCustomerCode();

    if (createCustomerDto.ownerId) {
      const owner = await this.prisma.user.findUnique({
        where: { id: createCustomerDto.ownerId },
      });
      if (!owner) {
        throw new NotFoundException('Owner user not found');
      }
    }

    const customer = await this.prisma.customer.create({
      data: {
        customerCode,
        companyName: createCustomerDto.companyName,
        customerType: createCustomerDto.customerType,
        industry: createCustomerDto.industry,
        address: createCustomerDto.address,
        city: createCustomerDto.city,
        province: createCustomerDto.province,
        postalCode: createCustomerDto.postalCode,
        country: createCustomerDto.country,
        phone: createCustomerDto.phone,
        email: createCustomerDto.email,
        website: createCustomerDto.website,
        taxId: createCustomerDto.taxId,
        notes: createCustomerDto.notes,
        ownerId: createCustomerDto.ownerId,
      },
      include: {
        owner: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        contacts: true,
      },
    });

    return customer;
  }

  async findAll(queryDto: QueryCustomerDto) {
    const { page, limit, search, sortBy, sortOrder, industry, status, ownerId, customerType } = queryDto;
    const skip = (page - 1) * limit;

    const where: Prisma.CustomerWhereInput = {
      deletedAt: null,
    };

    if (industry) {
      where.industry = { contains: industry, mode: 'insensitive' };
    }

    if (status) {
      where.status = status as any;
    }

    if (ownerId) {
      where.ownerId = ownerId;
    }

    if (customerType) {
      where.customerType = customerType as any;
    }

    if (search) {
      where.OR = [
        { companyName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { customerCode: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
      ];
    }

    const allowedSortFields = ['companyName', 'customerCode', 'status', 'createdAt', 'updatedAt', 'revenue'];
    const actualSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';

    const [customers, total] = await Promise.all([
      this.prisma.customer.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [actualSortBy]: sortOrder },
        include: {
          owner: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
          _count: { select: { contacts: true, opportunities: true, tickets: true } },
        },
      }),
      this.prisma.customer.count({ where }),
    ]);

    return {
      data: customers,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        owner: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        contacts: true,
        opportunities: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
        tickets: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
        _count: {
          select: { contacts: true, opportunities: true, quotations: true, tickets: true },
        },
      },
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    return customer;
  }

  async update(id: string, updateCustomerDto: UpdateCustomerDto) {
    const existing = await this.prisma.customer.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundException('Customer not found');
    }

    if (updateCustomerDto.ownerId) {
      const owner = await this.prisma.user.findUnique({
        where: { id: updateCustomerDto.ownerId },
      });
      if (!owner) {
        throw new NotFoundException('Owner user not found');
      }
    }

    const data: Prisma.CustomerUpdateInput = {};

    if (updateCustomerDto.companyName) data.companyName = updateCustomerDto.companyName;
    if (updateCustomerDto.customerType) data.customerType = updateCustomerDto.customerType;
    if (updateCustomerDto.industry !== undefined) data.industry = updateCustomerDto.industry;
    if (updateCustomerDto.address !== undefined) data.address = updateCustomerDto.address;
    if (updateCustomerDto.city !== undefined) data.city = updateCustomerDto.city;
    if (updateCustomerDto.province !== undefined) data.province = updateCustomerDto.province;
    if (updateCustomerDto.postalCode !== undefined) data.postalCode = updateCustomerDto.postalCode;
    if (updateCustomerDto.country) data.country = updateCustomerDto.country;
    if (updateCustomerDto.phone !== undefined) data.phone = updateCustomerDto.phone;
    if (updateCustomerDto.email !== undefined) data.email = updateCustomerDto.email;
    if (updateCustomerDto.website !== undefined) data.website = updateCustomerDto.website;
    if (updateCustomerDto.taxId !== undefined) data.taxId = updateCustomerDto.taxId;
    if (updateCustomerDto.notes !== undefined) data.notes = updateCustomerDto.notes;
    if (updateCustomerDto.ownerId !== undefined) {
      data.owner = updateCustomerDto.ownerId
        ? { connect: { id: updateCustomerDto.ownerId } }
        : { disconnect: true };
    }

    return this.prisma.customer.update({
      where: { id },
      data,
      include: {
        owner: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        contacts: true,
      },
    });
  }

  async remove(id: string) {
    const customer = await this.prisma.customer.findUnique({ where: { id } });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    await this.prisma.customer.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return { message: 'Customer deleted successfully' };
  }

  async getTimeline(id: string) {
    const customer = await this.prisma.customer.findUnique({ where: { id } });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    const timeline = await this.prisma.timelineItem.findMany({
      where: { customerId: id },
      orderBy: { createdAt: 'desc' },
    });

    return timeline;
  }

  async getStats() {
    const [total, active, inactive, churned, prospect] = await Promise.all([
      this.prisma.customer.count({ where: { deletedAt: null } }),
      this.prisma.customer.count({ where: { status: 'ACTIVE', deletedAt: null } }),
      this.prisma.customer.count({ where: { status: 'INACTIVE', deletedAt: null } }),
      this.prisma.customer.count({ where: { status: 'CHURNED', deletedAt: null } }),
      this.prisma.customer.count({ where: { status: 'PROSPECT', deletedAt: null } }),
    ]);

    const revenueAgg = await this.prisma.customer.aggregate({
      where: { deletedAt: null },
      _sum: { revenue: true },
    });

    const byIndustry = await this.prisma.customer.groupBy({
      by: ['industry'],
      where: { deletedAt: null, industry: { not: null } },
      _count: { id: true },
    });

    return {
      total,
      active,
      inactive,
      churned,
      prospect,
      totalRevenue: revenueAgg._sum.revenue || 0,
      byIndustry,
    };
  }
}
