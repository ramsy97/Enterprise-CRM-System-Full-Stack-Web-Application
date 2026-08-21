import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';
import { QueryContactDto } from './dto/query-contact.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class ContactsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createContactDto: CreateContactDto) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: createContactDto.customerId },
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    if (createContactDto.isPrimary) {
      await this.prisma.contact.updateMany({
        where: {
          customerId: createContactDto.customerId,
          isPrimary: true,
        },
        data: { isPrimary: false },
      });
    }

    return this.prisma.contact.create({
      data: {
        firstName: createContactDto.firstName,
        lastName: createContactDto.lastName,
        email: createContactDto.email,
        phone: createContactDto.phone,
        mobile: createContactDto.mobile,
        position: createContactDto.position,
        department: createContactDto.department,
        isPrimary: createContactDto.isPrimary || false,
        customerId: createContactDto.customerId,
      },
      include: {
        customer: {
          select: { id: true, companyName: true },
        },
      },
    });
  }

  async findAll(query: QueryContactDto) {
    const { page, limit, search, customerId, sortBy, sortOrder } = query;

    const where: Prisma.ContactWhereInput = {};

    if (customerId) {
      where.customerId = customerId;
    }

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { position: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.contact.findMany({
        where,
        include: {
          customer: {
            select: { id: true, companyName: true },
          },
        },
        orderBy:
          sortBy === 'createdAt'
            ? [{ isPrimary: 'desc' }, { createdAt: sortOrder }]
            : { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.contact.count({ where }),
    ]);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const contact = await this.prisma.contact.findUnique({
      where: { id },
      include: {
        customer: {
          select: { id: true, companyName: true, phone: true, email: true },
        },
      },
    });

    if (!contact) {
      throw new NotFoundException('Contact not found');
    }

    return contact;
  }

  async update(id: string, updateContactDto: UpdateContactDto) {
    const existing = await this.prisma.contact.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundException('Contact not found');
    }

    if (updateContactDto.customerId) {
      const customer = await this.prisma.customer.findUnique({
        where: { id: updateContactDto.customerId },
      });
      if (!customer) {
        throw new NotFoundException('Customer not found');
      }
    }

    if (updateContactDto.isPrimary && updateContactDto.customerId) {
      await this.prisma.contact.updateMany({
        where: {
          customerId: updateContactDto.customerId || existing.customerId,
          isPrimary: true,
          id: { not: id },
        },
        data: { isPrimary: false },
      });
    }

    const data: Prisma.ContactUpdateInput = {};

    if (updateContactDto.firstName) data.firstName = updateContactDto.firstName;
    if (updateContactDto.lastName) data.lastName = updateContactDto.lastName;
    if (updateContactDto.email !== undefined) data.email = updateContactDto.email;
    if (updateContactDto.phone !== undefined) data.phone = updateContactDto.phone;
    if (updateContactDto.mobile !== undefined) data.mobile = updateContactDto.mobile;
    if (updateContactDto.position !== undefined) data.position = updateContactDto.position;
    if (updateContactDto.department !== undefined) data.department = updateContactDto.department;
    if (updateContactDto.isPrimary !== undefined) data.isPrimary = updateContactDto.isPrimary;
    if (updateContactDto.customerId) {
      data.customer = { connect: { id: updateContactDto.customerId } };
    }

    return this.prisma.contact.update({
      where: { id },
      data,
      include: {
        customer: {
          select: { id: true, companyName: true },
        },
      },
    });
  }

  async remove(id: string) {
    const contact = await this.prisma.contact.findUnique({ where: { id } });

    if (!contact) {
      throw new NotFoundException('Contact not found');
    }

    await this.prisma.contact.delete({ where: { id } });

    return { message: 'Contact deleted successfully' };
  }
}
