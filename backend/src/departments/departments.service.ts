import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';

@Injectable()
export class DepartmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createDepartmentDto: CreateDepartmentDto) {
    const existing = await this.prisma.department.findUnique({
      where: { name: createDepartmentDto.name },
    });

    if (existing) {
      throw new ConflictException('Department with this name already exists');
    }

    return this.prisma.department.create({
      data: {
        name: createDepartmentDto.name,
        description: createDepartmentDto.description,
      },
      include: {
        _count: { select: { users: true } },
      },
    });
  }

  async findAll() {
    return this.prisma.department.findMany({
      include: {
        _count: { select: { users: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const department = await this.prisma.department.findUnique({
      where: { id },
      include: {
        users: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        _count: { select: { users: true } },
      },
    });

    if (!department) {
      throw new NotFoundException('Department not found');
    }

    return department;
  }

  async update(id: string, updateDepartmentDto: UpdateDepartmentDto) {
    const existing = await this.prisma.department.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundException('Department not found');
    }

    if (updateDepartmentDto.name && updateDepartmentDto.name !== existing.name) {
      const nameTaken = await this.prisma.department.findUnique({
        where: { name: updateDepartmentDto.name },
      });
      if (nameTaken) {
        throw new ConflictException('Department name already exists');
      }
    }

    return this.prisma.department.update({
      where: { id },
      data: {
        name: updateDepartmentDto.name,
        description: updateDepartmentDto.description,
      },
      include: {
        _count: { select: { users: true } },
      },
    });
  }

  async remove(id: string) {
    const department = await this.prisma.department.findUnique({
      where: { id },
      include: { _count: { select: { users: true } } },
    });

    if (!department) {
      throw new NotFoundException('Department not found');
    }

    if (department._count.users > 0) {
      throw new ConflictException(
        'Cannot delete department with assigned users. Reassign users first.',
      );
    }

    await this.prisma.department.delete({ where: { id } });

    return { message: 'Department deleted successfully' };
  }
}
