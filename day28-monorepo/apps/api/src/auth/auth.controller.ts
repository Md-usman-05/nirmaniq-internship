import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Throttle } from '@nestjs/throttler';
import {
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { scryptSync, timingSafeEqual } from 'node:crypto';
import type { AuthUser } from '@training/types';
import {
  AuthLoginResponseDto,
  AuthRefreshResponseDto,
  LoginDto,
  RefreshTokenDto,
} from './dto/auth.dto.js';

function verifyPassword(password: string, encoded: string): boolean {
  const [saltHex, hashHex] = encoded.split(':');
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = scryptSync(
    password,
    Buffer.from(saltHex, 'hex'),
    expected.length,
  );
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
@ApiTags('Auth')
@Controller('auth')
@Throttle({ default: { limit: 5, ttl: 60_000 } })
export class AuthController {
  constructor(private readonly jwtService: JwtService) {}
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate user and issue JWT token pair' })
  @ApiOkResponse({ type: AuthLoginResponseDto })
  @ApiUnauthorizedResponse({ description: 'Invalid email or password.' })
  @ApiTooManyRequestsResponse({
    description: 'Authentication is limited to 5 requests per minute.',
  })
  async login(@Body() body: LoginDto): Promise<AuthLoginResponseDto> {
    const email = body.email.trim().toLowerCase();
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const hash = process.env.ADMIN_PASSWORD_HASH;
    if (
      !adminEmail ||
      !hash ||
      email !== adminEmail ||
      !verifyPassword(body.password, hash)
    )
      throw new UnauthorizedException('Invalid email or password.');
    const user: AuthUser = {
      id: 'usr-admin-01',
      name: 'Md. Usman',
      email: adminEmail,
      role: 'PM',
    };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        { sub: user.id, email: user.email, role: user.role, type: 'access' },
        { expiresIn: '15m' },
      ),
      this.jwtService.signAsync(
        { sub: user.id, email: user.email, role: user.role, type: 'refresh' },
        { expiresIn: '7d' },
      ),
    ]);
    return { user, accessToken, refreshToken };
  }
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate access and refresh tokens' })
  @ApiOkResponse({ type: AuthRefreshResponseDto })
  async refresh(
    @Body() body: RefreshTokenDto,
  ): Promise<AuthRefreshResponseDto> {
    try {
      const payload = await this.jwtService.verifyAsync<{
        sub: string;
        email: string;
        role: string;
        type: string;
      }>(body.refreshToken);
      if (payload.type !== 'refresh') throw new UnauthorizedException();
      const [accessToken, refreshToken] = await Promise.all([
        this.jwtService.signAsync(
          { ...payload, type: 'access' },
          { expiresIn: '15m' },
        ),
        this.jwtService.signAsync(
          { ...payload, type: 'refresh' },
          { expiresIn: '7d' },
        ),
      ]);
      return { accessToken, refreshToken };
    } catch {
      throw new UnauthorizedException('Refresh token expired or invalid.');
    }
  }
}
