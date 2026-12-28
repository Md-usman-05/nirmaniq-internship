import { UserRole, type AuthTokensResponse, type AuthUser } from '@cpt/types';
import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PiiSafeLogger } from '../common/logger/pii-safe.logger';
import { UserEntity } from '../database/entities';
import type { JwtPayload } from './jwt-auth.guard';
import { hashPassword, verifyPassword } from './password.util';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    private readonly jwtService: JwtService,
    private readonly logger: PiiSafeLogger,
  ) {}

  private toAuthUser(entity: UserEntity): AuthUser {
    return {
      id: entity.id,
      name: entity.name,
      email: entity.email,
      role: entity.role,
    };
  }

  private async issueTokens(user: AuthUser): Promise<AuthTokensResponse> {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        { sub: user.id, email: user.email, name: user.name, role: user.role, type: 'access' },
        { secret: process.env.JWT_SECRET, expiresIn: '15m' },
      ),
      this.jwtService.signAsync(
        { sub: user.id, email: user.email, name: user.name, role: user.role, type: 'refresh' },
        { secret: process.env.JWT_REFRESH_SECRET, expiresIn: '7d' },
      ),
    ]);
    return { user, accessToken, refreshToken };
  }

  async register(input: {
    name: string;
    email: string;
    password: string;
  }): Promise<AuthTokensResponse> {
    const email = input.email.trim().toLowerCase();
    const exists = await this.users.findOne({ where: { email } });
    if (exists) {
      throw new ConflictException('Email is already registered.');
    }

    const saved = await this.users.save(
      this.users.create({
        name: input.name.trim(),
        email,
        passwordHash: hashPassword(input.password),
        role: UserRole.SE,
      }),
    );
    this.logger.log({ event: 'user_registered', email, role: saved.role }, 'AuthService');
    return this.issueTokens(this.toAuthUser(saved));
  }

  async login(emailInput: string, password: string): Promise<AuthTokensResponse> {
    const email = emailInput.trim().toLowerCase();
    const user = await this.users.findOne({ where: { email } });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      this.logger.warn({ event: 'login_failed', email }, 'AuthService');
      throw new UnauthorizedException('Invalid email or password.');
    }
    this.logger.log({ event: 'login_success', email, role: user.role }, 'AuthService');
    return this.issueTokens(this.toAuthUser(user));
  }

  async refresh(refreshToken: string): Promise<AuthTokensResponse> {
    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET,
      });
      if (payload.type !== 'refresh') {
        throw new UnauthorizedException('Invalid refresh token.');
      }
      const user = await this.users.findOne({ where: { id: payload.sub } });
      if (!user) {
        throw new UnauthorizedException('User no longer exists.');
      }
      return this.issueTokens(this.toAuthUser(user));
    } catch {
      throw new UnauthorizedException('Refresh token expired or invalid.');
    }
  }

  async getProfile(userId: string): Promise<AuthUser> {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found.');
    }
    return this.toAuthUser(user);
  }
}
