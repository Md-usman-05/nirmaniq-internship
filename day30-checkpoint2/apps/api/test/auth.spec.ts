import { UserRole } from '@cpt/types';
import {
  ConflictException,
  ForbiddenException,
  HttpException,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Repository } from 'typeorm';
import { AuthController } from '../src/auth/auth.controller';
import { AuthService } from '../src/auth/auth.service';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';
import { hashPassword, verifyPassword } from '../src/auth/password.util';
import { RolesGuard } from '../src/auth/roles.guard';
import type { PiiSafeLogger } from '../src/common/logger/pii-safe.logger';
import type { UserEntity } from '../src/database/entities';

describe('Auth, Password Util & Guards', () => {
  const logger = { log: jest.fn(), warn: jest.fn(), error: jest.fn() } as unknown as PiiSafeLogger;

  beforeAll(() => {
    process.env.JWT_SECRET = 'unit-test-access-secret';
    process.env.JWT_REFRESH_SECRET = 'unit-test-refresh-secret';
  });

  it('hashes and verifies passwords safely via scrypt', () => {
    const hashed = hashPassword('Manager@123');
    expect(verifyPassword('Manager@123', hashed)).toBe(true);
    expect(verifyPassword('WrongPass', hashed)).toBe(false);
    expect(verifyPassword('Manager@123', 'malformed')).toBe(false);
  });

  it('registers, logs in, refreshes, fetches profile, and handles error paths', async () => {
    const storedUser: UserEntity = {
      id: 'u-1',
      name: 'Priya',
      email: 'pm@nirmaniq.com',
      passwordHash: hashPassword('Manager@123'),
      role: UserRole.PM,
      createdAt: new Date(),
    };
    const repo = {
      findOne: jest
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(storedUser)
        .mockResolvedValueOnce(storedUser)
        .mockResolvedValueOnce(storedUser)
        .mockResolvedValueOnce(storedUser)
        .mockResolvedValueOnce(storedUser)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null),
      create: jest.fn((d: Partial<UserEntity>) => ({ ...storedUser, ...d })),
      save: jest.fn(async (d: UserEntity) => d),
    } as unknown as Repository<UserEntity>;

    const jwt = new JwtService({});
    const service = new AuthService(repo, jwt, logger);
    const controller = new AuthController(service);

    const reg = await controller.register({
      name: 'Priya',
      email: 'pm@nirmaniq.com',
      password: 'Manager@123',
    });
    expect(reg.accessToken).toBeTruthy();

    await expect(
      controller.register({ name: 'Dup', email: 'pm@nirmaniq.com', password: 'Manager@123' }),
    ).rejects.toBeInstanceOf(ConflictException);

    const logged = await controller.login({ email: 'pm@nirmaniq.com', password: 'Manager@123' });
    expect(logged.user.role).toBe(UserRole.PM);

    const refreshed = await controller.refresh({ refreshToken: logged.refreshToken });
    expect(refreshed.accessToken).toBeTruthy();

    const me = await controller.me({ user: { sub: 'u-1' } } as never);
    expect(me.email).toBe('pm@nirmaniq.com');

    await expect(
      controller.login({ email: 'pm@nirmaniq.com', password: 'bad' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    await expect(
      controller.refresh({ refreshToken: logged.refreshToken }),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    await expect(controller.me({ user: { sub: 'missing' } } as never)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );

    await expect(controller.refresh({ refreshToken: logged.accessToken })).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('enforces JwtAuthGuard (401, wrong type, 451, valid) and RolesGuard (403, allow)', async () => {
    const jwt = new JwtService({});
    const guard = new JwtAuthGuard(jwt);

    const makeCtx = (
      headers: Record<string, string | undefined>,
      user?: unknown,
    ): ExecutionContext =>
      ({
        switchToHttp: () => ({ getRequest: () => ({ headers, user }) }),
        getHandler: () => ({}),
        getClass: () => ({}),
      }) as unknown as ExecutionContext;

    await expect(guard.canActivate(makeCtx({}))).rejects.toBeInstanceOf(UnauthorizedException);

    const validToken = await jwt.signAsync(
      { sub: 'u-1', email: 'pm@nirmaniq.com', name: 'Priya', role: UserRole.PM, type: 'access' },
      { secret: process.env.JWT_SECRET, expiresIn: '5m' },
    );
    expect(await guard.canActivate(makeCtx({ authorization: `Bearer ${validToken}` }))).toBe(true);

    const refreshToken = await jwt.signAsync(
      { sub: 'u-1', email: 'pm@nirmaniq.com', name: 'Priya', role: UserRole.PM, type: 'refresh' },
      { secret: process.env.JWT_SECRET, expiresIn: '5m' },
    );
    await expect(
      guard.canActivate(makeCtx({ authorization: `Bearer ${refreshToken}` })),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    const expiredToken = await jwt.signAsync(
      { sub: 'u-1', email: 'pm@nirmaniq.com', name: 'Priya', role: UserRole.PM, type: 'access' },
      { secret: process.env.JWT_SECRET, expiresIn: -1 },
    );
    await expect(
      guard.canActivate(makeCtx({ authorization: `Bearer ${expiredToken}` })),
    ).rejects.toThrow(HttpException);

    const reflector = {
      getAllAndOverride: jest
        .fn()
        .mockReturnValueOnce(undefined)
        .mockReturnValueOnce([UserRole.PM])
        .mockReturnValueOnce([UserRole.PM]),
    } as unknown as Reflector;
    const rolesGuard = new RolesGuard(reflector);
    expect(rolesGuard.canActivate(makeCtx({}))).toBe(true);
    expect(rolesGuard.canActivate(makeCtx({}, { role: UserRole.PM }))).toBe(true);
    expect(() => rolesGuard.canActivate(makeCtx({}, { role: UserRole.SE }))).toThrow(
      ForbiddenException,
    );
  });
});
