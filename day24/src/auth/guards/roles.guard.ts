import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator.js';
import { UserRole } from '../entities/user.entity.js';
import type { AuthenticatedRequest } from './jwt-auth.guard.js';

const ROLE_HIERARCHY: Record<UserRole, number> = {
  [UserRole.SA]: 7,
  [UserRole.TA]: 6,
  [UserRole.PD]: 5,
  [UserRole.CXO]: 4,
  [UserRole.PM]: 3,
  [UserRole.PE]: 2,
  [UserRole.SE]: 1,
};

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const userRole = request.user?.role;

    if (!userRole) {
      throw new ForbiddenException('User role missing from token.');
    }

    const userRank = ROLE_HIERARCHY[userRole] ?? 0;
    const minRequiredRank = Math.min(
      ...requiredRoles.map((r) => ROLE_HIERARCHY[r] ?? Number.MAX_SAFE_INTEGER),
    );

    if (userRank < minRequiredRank) {
      throw new ForbiddenException(
        `Role "${userRole}" does not have permission to perform this action.`,
      );
    }

    return true;
  }
}