import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createRoleDto: CreateRoleDto) {
    const existingRole = await this.prisma.role.findUnique({
      where: { name: createRoleDto.name },
    });

    if (existingRole) {
      throw new ConflictException(`Role "${createRoleDto.name}" already exists`);
    }

    const data: Prisma.RoleCreateInput = {
      name: createRoleDto.name,
      description: createRoleDto.description,
    };

    if (createRoleDto.permissions && createRoleDto.permissions.length > 0) {
      data.permissions = {
        connectOrCreate: createRoleDto.permissions.map((perm) => ({
          where: { module_action: { module: perm.module, action: perm.action } },
          create: { module: perm.module, action: perm.action },
        })),
      };
    }

    return this.prisma.role.create({
      data,
      include: { permissions: true },
    });
  }

  async findAll() {
    return this.prisma.role.findMany({
      include: {
        permissions: true,
        _count: { select: { users: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: {
        permissions: true,
        _count: { select: { users: true } },
      },
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    return role;
  }

  async update(id: string, updateRoleDto: UpdateRoleDto) {
    const existingRole = await this.prisma.role.findUnique({ where: { id } });

    if (!existingRole) {
      throw new NotFoundException('Role not found');
    }

    if (updateRoleDto.permissions) {
      await this.prisma.role.update({
        where: { id },
        data: {
          permissions: {
            set: [],
          },
        },
      });

      return this.prisma.role.update({
        where: { id },
        data: {
          description: updateRoleDto.description,
          permissions: {
            connectOrCreate: updateRoleDto.permissions.map((perm) => ({
              where: { module_action: { module: perm.module, action: perm.action } },
              create: { module: perm.module, action: perm.action },
            })),
          },
        },
        include: { permissions: true },
      });
    }

    return this.prisma.role.update({
      where: { id },
      data: {
        description: updateRoleDto.description,
      },
      include: { permissions: true },
    });
  }

  async getPermissions(id: string) {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: { permissions: true },
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    return role.permissions;
  }
}
