import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../prisma/prisma.service';
import { PERMISSIONS_KEY } from './permissions.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!required || required.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user?.userId) {
      throw new ForbiddenException('Access denied');
    }

    const dbUser = await this.prisma.user.findUnique({
      where: { id: user.userId },
      select: {
        isActive: true,
        role: { select: { name: true, permissions: true } },
      },
    });

    if (!dbUser || !dbUser.isActive) {
      throw new ForbiddenException('Account is inactive');
    }

    if (dbUser.role.name === 'SUPER_ADMIN') {
      return true;
    }

    const owned = new Set(
      dbUser.role.permissions.map(
        (p) => `${p.module.toLowerCase()}:${p.action.toLowerCase()}`,
      ),
    );

    for (const permission of required) {
      if (owned.has(permission.toLowerCase())) {
        return true;
      }
    }

    throw new ForbiddenException(
      `Missing required permission: ${required.join(' or ')}`,
    );
  }
}
