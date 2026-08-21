import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { CreateLeadSourceDto } from './dto/create-lead-source.dto';
import { UpdateLeadSourceDto } from './dto/update-lead-source.dto';

@Injectable()
export class LeadSourcesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createLeadSourceDto: CreateLeadSourceDto) {
    const existing = await this.prisma.leadSource.findUnique({
      where: { name: createLeadSourceDto.name },
    });

    if (existing) {
      throw new ConflictException('Lead source with this name already exists');
    }

    return this.prisma.leadSource.create({
      data: {
        name: createLeadSourceDto.name,
        description: createLeadSourceDto.description,
      },
      include: {
        _count: { select: { leads: true } },
      },
    });
  }

  async findAll() {
    return this.prisma.leadSource.findMany({
      include: {
        _count: { select: { leads: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const leadSource = await this.prisma.leadSource.findUnique({
      where: { id },
      include: {
        _count: { select: { leads: true } },
      },
    });

    if (!leadSource) {
      throw new NotFoundException('Lead source not found');
    }

    return leadSource;
  }

  async update(id: string, updateLeadSourceDto: UpdateLeadSourceDto) {
    const existing = await this.prisma.leadSource.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundException('Lead source not found');
    }

    if (updateLeadSourceDto.name && updateLeadSourceDto.name !== existing.name) {
      const nameTaken = await this.prisma.leadSource.findUnique({
        where: { name: updateLeadSourceDto.name },
      });
      if (nameTaken) {
        throw new ConflictException('Lead source name already exists');
      }
    }

    return this.prisma.leadSource.update({
      where: { id },
      data: {
        name: updateLeadSourceDto.name,
        description: updateLeadSourceDto.description,
      },
      include: {
        _count: { select: { leads: true } },
      },
    });
  }

  async remove(id: string) {
    const leadSource = await this.prisma.leadSource.findUnique({ where: { id } });

    if (!leadSource) {
      throw new NotFoundException('Lead source not found');
    }

    await this.prisma.leadSource.delete({ where: { id } });

    return { message: 'Lead source deleted successfully' };
  }
}
