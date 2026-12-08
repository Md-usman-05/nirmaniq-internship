import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator.js';
import { ROLE_HIERARCHY, Role } from './roles.enum.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();

    // Populate req.user from headers for local Day 21 testing (replaces JwtAuthGuard)
    if (!request.user) {
      const headerRole = (request.headers['x-user-role'] as string)?.toUpperCase() as Role;
      const tenantId = (request.headers['x-tenant-id'] as string) || 'tenant-default';

      if (headerRole && ROLE_HIERARCHY[headerRole]) {
        request.user = {
          id: 'user-101',
          email: 'engineer@nirmaniq.com',
          role: headerRole,
          tenantId,
        };
        request.tenantId = tenantId;
      }
    }

    const userRole: Role | undefined = request.user?.role;
    if (!userRole || !ROLE_HIERARCHY[userRole]) {
      throw new ForbiddenException('Missing or invalid user role');
    }

    const userLevel = ROLE_HIERARCHY[userRole];
    const minRequiredLevel = Math.min(
      ...requiredRoles.map((role) => ROLE_HIERARCHY[role]),
    );

    if (userLevel < minRequiredLevel) {
      throw new ForbiddenException(
        `Role "${userRole}" is below the minimum required role (${requiredRoles.join(', ')})`,
      );
    }

    return true;
  }
}