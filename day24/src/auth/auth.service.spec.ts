import { jest } from '@jest/globals';
import {
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import bcrypt from 'bcryptjs';
import { createHash } from 'node:crypto';
import { AuthService, type RefreshTokenPayload } from './auth.service.js';
import { RefreshToken } from './entities/refresh-token.entity.js';
import { User, UserRole } from './entities/user.entity.js';

describe('AuthService', () => {
  let service: AuthService;

  const mockUserRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockRefreshTokenRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
  };

  const mockJwtService = {
    signAsync: jest.fn(),
    verifyAsync: jest.fn(),
  };

  const sha256 = (value: string) =>
    createHash('sha256').update(value).digest('hex');

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(User), useValue: mockUserRepo },
        {
          provide: getRepositoryToken(RefreshToken),
          useValue: mockRefreshTokenRepo,
        },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  // ---------------------------------------------------------------------------
  // register()
  // ---------------------------------------------------------------------------
  describe('register', () => {
    it('should hash password, save user, and return access + refresh tokens', async () => {
      const dto = {
        name: 'Md Usman',
        email: 'Usman@NirmanIQ.com',
        password: 'StrongPassword123!',
        role: UserRole.PM,
      };

      mockUserRepo.findOne.mockResolvedValue(null);
      mockUserRepo.create.mockImplementation((input: Partial<User>) => ({
        id: 'user-uuid-001',
        createdAt: new Date(),
        ...input,
      }));
      mockUserRepo.save.mockImplementation(async (u: User) => u);
      mockRefreshTokenRepo.create.mockImplementation(
        (input: Partial<RefreshToken>) => input,
      );
      mockRefreshTokenRepo.save.mockImplementation(
        async (t: RefreshToken) => t,
      );
      mockJwtService.signAsync
        .mockResolvedValueOnce('signed-access-token')
        .mockResolvedValueOnce('signed-refresh-token');

      const result = await service.register(dto);

      // Verify password was hashed (never stored in plain text)
      const createdUserArg = mockUserRepo.create.mock.calls[0][0] as User;
      expect(createdUserArg.email).toBe('usman@nirmaniq.com');
      expect(createdUserArg.passwordHash).not.toBe(dto.password);
      expect(
        await bcrypt.compare(dto.password, createdUserArg.passwordHash),
      ).toBe(true);

      // Verify returned payload exposes tokens & sanitized user (no passwordHash)
      expect(result).toEqual({
        user: {
          id: 'user-uuid-001',
          name: 'Md Usman',
          email: 'usman@nirmaniq.com',
          role: UserRole.PM,
        },
        accessToken: 'signed-access-token',
        refreshToken: 'signed-refresh-token',
      });
      expect('passwordHash' in result.user).toBe(false);
      expect(mockRefreshTokenRepo.save).toHaveBeenCalledTimes(1);
    });

    it('should default user role to SE when role is omitted', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);
      mockUserRepo.create.mockImplementation((input: Partial<User>) => ({
        id: 'user-uuid-002',
        createdAt: new Date(),
        ...input,
      }));
      mockUserRepo.save.mockImplementation(async (u: User) => u);
      mockRefreshTokenRepo.create.mockImplementation((input: unknown) => input);
      mockRefreshTokenRepo.save.mockResolvedValue({});
      mockJwtService.signAsync
        .mockResolvedValueOnce('access-2')
        .mockResolvedValueOnce('refresh-2');

      const result = await service.register({
        name: 'Site Engineer',
        email: 'se@nirmaniq.com',
        password: 'Password123!',
      });

      expect(result.user.role).toBe(UserRole.SE);
    });

    it('should throw ConflictException when email is already registered', async () => {
      mockUserRepo.findOne.mockResolvedValue({
        id: 'existing-id',
        email: 'usman@nirmaniq.com',
      });

      await expect(
        service.register({
          name: 'Duplicate User',
          email: 'usman@nirmaniq.com',
          password: 'StrongPassword123!',
        }),
      ).rejects.toThrow(ConflictException);

      expect(mockUserRepo.save).not.toHaveBeenCalled();
      expect(mockJwtService.signAsync).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when password is shorter than 8 characters', async () => {
      await expect(
        service.register({
          name: 'Short Pass',
          email: 'short@nirmaniq.com',
          password: '12345',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(mockUserRepo.findOne).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------------------
  // login()
  // ---------------------------------------------------------------------------
  describe('login', () => {
    it('should return user and tokens when email and password are valid', async () => {
      const passwordHash = await bcrypt.hash('CorrectPass123!', 10);
      const existingUser: User = {
        id: 'user-uuid-001',
        name: 'Md Usman',
        email: 'usman@nirmaniq.com',
        passwordHash,
        role: UserRole.PM,
        createdAt: new Date(),
      };

      mockUserRepo.findOne.mockResolvedValue(existingUser);
      mockRefreshTokenRepo.create.mockImplementation((input: unknown) => input);
      mockRefreshTokenRepo.save.mockResolvedValue({});
      mockJwtService.signAsync
        .mockResolvedValueOnce('login-access-token')
        .mockResolvedValueOnce('login-refresh-token');

      const result = await service.login({
        email: 'USMAN@NirmanIQ.com',
        password: 'CorrectPass123!',
      });

      expect(result).toEqual({
        user: {
          id: 'user-uuid-001',
          name: 'Md Usman',
          email: 'usman@nirmaniq.com',
          role: UserRole.PM,
        },
        accessToken: 'login-access-token',
        refreshToken: 'login-refresh-token',
      });
      expect(mockUserRepo.findOne).toHaveBeenCalledWith({
        where: { email: 'usman@nirmaniq.com' },
      });
      expect(mockRefreshTokenRepo.save).toHaveBeenCalledTimes(1);
    });

    it('should throw UnauthorizedException when user is not found', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);

      await expect(
        service.login({
          email: 'nobody@nirmaniq.com',
          password: 'AnyPassword123!',
        }),
      ).rejects.toThrow(UnauthorizedException);

      expect(mockJwtService.signAsync).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when password is wrong', async () => {
      const passwordHash = await bcrypt.hash('RealPassword123!', 10);
      mockUserRepo.findOne.mockResolvedValue({
        id: 'user-uuid-001',
        name: 'Md Usman',
        email: 'usman@nirmaniq.com',
        passwordHash,
        role: UserRole.PM,
        createdAt: new Date(),
      });

      await expect(
        service.login({
          email: 'usman@nirmaniq.com',
          password: 'WrongPassword999!',
        }),
      ).rejects.toThrow(UnauthorizedException);

      expect(mockJwtService.signAsync).not.toHaveBeenCalled();
      expect(mockRefreshTokenRepo.save).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------------------
  // refreshToken()
  // ---------------------------------------------------------------------------
  describe('refreshToken', () => {
    const validRawToken = 'valid-refresh-jwt-string';
    const validPayload: RefreshTokenPayload = {
      sub: 'user-uuid-001',
      email: 'usman@nirmaniq.com',
      role: UserRole.PM,
      jti: 'token-jti-001',
      family: 'family-uuid-001',
      type: 'refresh',
    };

    const activeUser: User = {
      id: 'user-uuid-001',
      name: 'Md Usman',
      email: 'usman@nirmaniq.com',
      passwordHash: 'hashed',
      role: UserRole.PM,
      createdAt: new Date(),
    };

    it('should rotate refresh token and return new token pair when token is valid', async () => {
      const storedToken: RefreshToken = {
        id: validPayload.jti,
        userId: activeUser.id,
        family: validPayload.family,
        tokenHash: sha256(validRawToken),
        isRevoked: false,
        expiresAt: new Date(Date.now() + 60_000),
        createdAt: new Date(),
      };

      mockJwtService.verifyAsync.mockResolvedValue(validPayload);
      mockRefreshTokenRepo.findOne.mockResolvedValue(storedToken);
      mockUserRepo.findOne.mockResolvedValue(activeUser);
      mockRefreshTokenRepo.create.mockImplementation((input: unknown) => input);
      mockRefreshTokenRepo.save.mockResolvedValue({});
      mockJwtService.signAsync
        .mockResolvedValueOnce('rotated-access-token')
        .mockResolvedValueOnce('rotated-refresh-token');

      const result = await service.refreshToken(validRawToken);

      expect(result).toEqual({
        accessToken: 'rotated-access-token',
        refreshToken: 'rotated-refresh-token',
      });
      // Old token marked revoked, then new rotated token saved in same family
      expect(storedToken.isRevoked).toBe(true);
      expect(mockRefreshTokenRepo.save).toHaveBeenCalledTimes(2);
      const newSavedRecord = mockRefreshTokenRepo.create.mock
        .calls[0][0] as RefreshToken;
      expect(newSavedRecord.family).toBe(validPayload.family);
      expect(newSavedRecord.isRevoked).toBe(false);
    });

    it('should throw UnauthorizedException when JWT refresh token is expired', async () => {
      const expiredErr = new Error('jwt expired');
      expiredErr.name = 'TokenExpiredError';
      mockJwtService.verifyAsync.mockRejectedValue(expiredErr);

      await expect(service.refreshToken('expired-jwt')).rejects.toThrow(
        'Refresh token has expired.',
      );

      expect(mockRefreshTokenRepo.findOne).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException and revoke token when DB expiresAt has passed', async () => {
      const expiredStoredToken: RefreshToken = {
        id: validPayload.jti,
        userId: activeUser.id,
        family: validPayload.family,
        tokenHash: sha256(validRawToken),
        isRevoked: false,
        expiresAt: new Date(Date.now() - 10_000), // Already expired
        createdAt: new Date(),
      };

      mockJwtService.verifyAsync.mockResolvedValue(validPayload);
      mockRefreshTokenRepo.findOne.mockResolvedValue(expiredStoredToken);
      mockRefreshTokenRepo.save.mockResolvedValue(expiredStoredToken);

      await expect(service.refreshToken(validRawToken)).rejects.toThrow(
        'Refresh token has expired.',
      );

      expect(expiredStoredToken.isRevoked).toBe(true);
      expect(mockRefreshTokenRepo.save).toHaveBeenCalledWith(
        expiredStoredToken,
      );
      expect(mockJwtService.signAsync).not.toHaveBeenCalled();
    });

    it('should detect token reuse, revoke entire token family, and throw UnauthorizedException', async () => {
      const alreadyRevokedToken: RefreshToken = {
        id: validPayload.jti,
        userId: activeUser.id,
        family: validPayload.family,
        tokenHash: sha256(validRawToken),
        isRevoked: true, // Already rotated earlier -> replay attack!
        expiresAt: new Date(Date.now() + 60_000),
        createdAt: new Date(),
      };

      mockJwtService.verifyAsync.mockResolvedValue(validPayload);
      mockRefreshTokenRepo.findOne.mockResolvedValue(alreadyRevokedToken);
      mockRefreshTokenRepo.update.mockResolvedValue({ affected: 3 });

      await expect(service.refreshToken(validRawToken)).rejects.toThrow(
        /reuse detected/i,
      );

      // Verify ENTIRE token family was revoked in DB
      expect(mockRefreshTokenRepo.update).toHaveBeenCalledWith(
        { userId: activeUser.id, family: validPayload.family },
        { isRevoked: true },
      );
      expect(mockJwtService.signAsync).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when refresh token record is not found in DB', async () => {
      mockJwtService.verifyAsync.mockResolvedValue(validPayload);
      mockRefreshTokenRepo.findOne.mockResolvedValue(null);

      await expect(service.refreshToken(validRawToken)).rejects.toThrow(
        UnauthorizedException,
      );
      expect(mockJwtService.signAsync).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when raw token hash does not match stored hash', async () => {
      const mismatchedToken: RefreshToken = {
        id: validPayload.jti,
        userId: activeUser.id,
        family: validPayload.family,
        tokenHash: sha256('completely-different-token'),
        isRevoked: false,
        expiresAt: new Date(Date.now() + 60_000),
        createdAt: new Date(),
      };

      mockJwtService.verifyAsync.mockResolvedValue(validPayload);
      mockRefreshTokenRepo.findOne.mockResolvedValue(mismatchedToken);

      await expect(service.refreshToken(validRawToken)).rejects.toThrow(
        UnauthorizedException,
      );
      expect(mockJwtService.signAsync).not.toHaveBeenCalled();
    });
  });
});