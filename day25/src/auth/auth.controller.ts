import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Controller('auth')
export class AuthController {
  constructor(private readonly jwtService: JwtService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() body: { email: string; password: string }) {
    const email = (body.email ?? '').trim().toLowerCase();
    if (email !== 'admin@nirmaniq.com' || body.password !== 'Admin@123') {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const user = {
      id: 'usr-admin-01',
      name: 'Md. Usman',
      email: 'admin@nirmaniq.com',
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
  async refresh(@Body() body: { refreshToken: string }) {
    if (!body.refreshToken) {
      throw new UnauthorizedException('Refresh token is required.');
    }

    try {
      const payload = await this.jwtService.verifyAsync(body.refreshToken);
      if (payload.type !== 'refresh') {
        throw new UnauthorizedException('Invalid refresh token.');
      }

      const [accessToken, refreshToken] = await Promise.all([
        this.jwtService.signAsync(
          { sub: payload.sub, email: payload.email, role: payload.role, type: 'access' },
          { expiresIn: '15m' },
        ),
        this.jwtService.signAsync(
          { sub: payload.sub, email: payload.email, role: payload.role, type: 'refresh' },
          { expiresIn: '7d' },
        ),
      ]);

      return { accessToken, refreshToken };
    } catch {
      throw new UnauthorizedException('Refresh token expired or invalid.');
    }
  }
}