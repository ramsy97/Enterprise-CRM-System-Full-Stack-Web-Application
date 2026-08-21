import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import { createHash } from 'crypto';
import { AuthService } from '@/auth/auth.service';
import { PrismaService } from '@/prisma/prisma.service';
import { AuditService } from '@/common/services/audit.service';

const sha256 = (token: string) => createHash('sha256').update(token).digest('hex');

describe('AuthService (unit)', () => {
  let service: AuthService;
  let prisma: any;
  let jwt: { signAsync: jest.Mock; verify: jest.Mock };
  let audit: { log: jest.Mock };

  const activeUser = {
    id: 'user-1',
    email: 'sales@example.com',
    // bcrypt hash of 'Password123!'
    password: '$2b$12$LJ3m4s2hbHGuIeS8oQHd1eZVvJnRiGzq0QYhDcXkP9WjTj5fU1N2W',
    isActive: true,
    firstName: 'Sales',
    lastName: 'User',
    roleId: 'role-1',
    role: {
      id: 'role-1',
      name: 'SALES',
      permissions: [
        { module: 'leads', action: 'VIEW' },
        { module: 'quotations', action: 'CREATE' },
      ],
    },
  };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
      refreshToken: {
        create: jest.fn().mockResolvedValue({}),
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        delete: jest.fn().mockResolvedValue({}),
        deleteMany: jest.fn().mockResolvedValue({}),
      },
    };
    jwt = {
      signAsync: jest.fn().mockResolvedValue('signed-token'),
      verify: jest.fn().mockReturnValue({ userId: 'user-1' }),
    };
    audit = { log: jest.fn().mockResolvedValue({}) };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt },
        { provide: AuditService, useValue: audit },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
  });

  describe('login', () => {
    it('rejects unknown email', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(
        service.login({ email: 'ghost@example.com', password: 'x' } as never),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('rejects inactive accounts', async () => {
      prisma.user.findUnique.mockResolvedValue({ ...activeUser, isActive: false });
      await expect(
        service.login({ email: activeUser.email, password: 'Password123!' } as never),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('rejects wrong password', async () => {
      prisma.user.findUnique.mockResolvedValue(activeUser);
      await expect(
        service.login({ email: activeUser.email, password: 'wrong-password' } as never),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refreshToken', () => {
    it('rejects tokens that do not exist or are revoked', async () => {
      prisma.refreshToken.findUnique.mockResolvedValue(null);
      await expect(service.refreshToken('unknown-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('rejects expired refresh tokens', async () => {
      prisma.refreshToken.findUnique.mockResolvedValue({
        id: 'rt-1',
        token: sha256('expired-token'),
        userId: 'user-1',
        expiresAt: new Date(Date.now() - 60_000),
        user: activeUser,
      });
      await expect(service.refreshToken('expired-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('rotates a valid refresh token and issues a new pair', async () => {
      prisma.refreshToken.findUnique.mockResolvedValue({
        id: 'rt-1',
        token: sha256('valid-refresh'),
        userId: 'user-1',
        expiresAt: new Date(Date.now() + 60_000),
        user: activeUser,
      });

      const result = await service.refreshToken('valid-refresh');

      expect(result.accessToken).toBe('signed-token');
      expect(result.refreshToken).toBeDefined();
      // old token deleted, new one stored
      expect(prisma.refreshToken.delete).toHaveBeenCalledWith({
        where: { id: 'rt-1' },
      });
      expect(prisma.refreshToken.create).toHaveBeenCalled();
    });
  });

  describe('logout', () => {
    it('deletes the given refresh token and records LOGOUT audit', async () => {
      const result = await service.logout('user-1', 'some-token');
      expect(result.message).toBeDefined();
      expect(prisma.refreshToken.deleteMany).toHaveBeenCalledWith({
        where: { userId: 'user-1', token: sha256('some-token') },
      });
      expect(audit.log).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'LOGOUT', userId: 'user-1' }),
      );
    });
  });
});
