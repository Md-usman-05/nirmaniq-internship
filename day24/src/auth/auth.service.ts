import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcryptjs';
import { createHash, randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { RefreshToken } from './entities/refresh-token.entity.js';
import { User, UserRole } from './entities/user.entity.js';

export interface AuthResponse {
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
  accessToken: string;
  refreshToken: string;
}

export interface RefreshTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  jti: string;
  family: string;
  type: 'refresh';
}

const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const email = dto.email?.trim().toLowerCase();
    const name = dto.name?.trim();

    if (!email || !name) {
      throw new BadRequestException('Name and email are required.');
    }

    if (!dto.password || dto.password.length < 8) {
      throw new BadRequestException(
        'Password must be at least 8 characters long.',
      );
    }

    const existing = await this.userRepository.findOne({ where: { email } });
    if (existing) {
      throw new ConflictException(`Email "${email}" is already registered.`);
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const userEntity = this.userRepository.create({
      name,
      email,
      passwordHash,
      role: dto.role ?? UserRole.SE,
    });
    const savedUser = await this.userRepository.save(userEntity);

    const tokens = await this.issueTokenPair(savedUser);
    return {
      user: this.sanitizeUser(savedUser),
      ...tokens,
    };
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const email = dto.email?.trim().toLowerCase();
    const user = await this.userRepository.findOne({ where: { email } });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const tokens = await this.issueTokenPair(user);
    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async refreshToken(
    rawRefreshToken: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    if (!rawRefreshToken?.trim()) {
      throw new UnauthorizedException('Refresh token is required.');
    }

    let payload: RefreshTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<RefreshTokenPayload>(
        rawRefreshToken,
      );
    } catch (err: unknown) {
      const errorName = err instanceof Error ? err.name : '';
      if (errorName === 'TokenExpiredError') {
        throw new UnauthorizedException('Refresh token has expired.');
      }
      throw new UnauthorizedException('Invalid refresh token.');
    }

    if (payload.type !== 'refresh' || !payload.jti || !payload.family) {
      throw new UnauthorizedException('Invalid refresh token payload.');
    }

    const storedToken = await this.refreshTokenRepository.findOne({
      where: { id: payload.jti, userId: payload.sub },
    });

    if (!storedToken) {
      throw new UnauthorizedException('Refresh token not recognized.');
    }

    // Reuse detection: token was already rotated/revoked -> revoke entire session family
    if (storedToken.isRevoked) {
      await this.refreshTokenRepository.update(
        { userId: payload.sub, family: storedToken.family },
        { isRevoked: true },
      );
      throw new UnauthorizedException(
        'Refresh token reuse detected. All sessions in this family have been revoked.',
      );
    }

    // Verify token hash matches stored SHA-256 digest
    if (this.hashToken(rawRefreshToken) !== storedToken.tokenHash) {
      throw new UnauthorizedException('Refresh token mismatch.');
    }

    // Check database expiration timestamp
    if (storedToken.expiresAt.getTime() <= Date.now()) {
      storedToken.isRevoked = true;
      await this.refreshTokenRepository.save(storedToken);
      throw new UnauthorizedException('Refresh token has expired.');
    }

    const user = await this.userRepository.findOne({
      where: { id: payload.sub },
    });
    if (!user) {
      throw new UnauthorizedException('User no longer exists.');
    }

    // Rotate: revoke current refresh token and issue a fresh pair in the same family
    storedToken.isRevoked = true;
    await this.refreshTokenRepository.save(storedToken);

    return this.issueTokenPair(user, storedToken.family);
  }

  private async issueTokenPair(
    user: User,
    existingFamily?: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const tokenId = randomUUID();
    const family = existingFamily ?? randomUUID();

    const accessToken = await this.jwtService.signAsync(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        type: 'access',
      },
      { expiresIn: '15m' },
    );

    const refreshToken = await this.jwtService.signAsync(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        jti: tokenId,
        family,
        type: 'refresh',
      },
      { expiresIn: '7d' },
    );

    const refreshRecord = this.refreshTokenRepository.create({
      id: tokenId,
      userId: user.id,
      family,
      tokenHash: this.hashToken(refreshToken),
      isRevoked: false,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    });

    await this.refreshTokenRepository.save(refreshRecord);

    return { accessToken, refreshToken };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private sanitizeUser(user: User) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
  }
}