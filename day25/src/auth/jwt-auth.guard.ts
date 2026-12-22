import {
  CanActivate,
  ExecutionContext,
  HttpException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const authHeader: string | undefined = req.headers?.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing Bearer access token.');
    }

    const token = authHeader.slice(7).trim();

    // Allows testing the frontend 451 refresh interceptor on demand
    if (token === 'EXPIRED_TOKEN') {
      throw new HttpException('Access token expired.', 451);
    }

    try {
      const payload = await this.jwtService.verifyAsync(token);
      if (payload.type !== 'access') {
        throw new UnauthorizedException('Invalid token type.');
      }
      req.user = payload;
      return true;
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'TokenExpiredError') {
        throw new HttpException('Access token expired.', 451);
      }
      throw new UnauthorizedException('Invalid access token.');
    }
  }
}