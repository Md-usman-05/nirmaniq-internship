import { Controller, Get, UseGuards } from '@nestjs/common';
import { Roles } from './roles.decorator.js';
import { RolesGuard } from './roles.guard.js';
import { CurrentUser } from './current-user.decorator.js';
import { CurrentTenant } from './current-tenant.decorator.js';

import { type AuthUser, Role } from './roles.enum.js';

@Controller('demo-rbac')
@UseGuards(RolesGuard)
export class DemoController {
  @Get('pm-only')
  @Roles(Role.PM)
  getPmDashboard(
    @CurrentUser() user: AuthUser,
    @CurrentTenant() tenantId: string,
  ) {
    return {
      message: 'Access granted to PM+ dashboard',
      user,
      tenantId,
    };
  }

  @Get('cxo-only')
  @Roles(Role.CXO)
  getExecutiveReport(@CurrentUser('role') role: Role) {
    return {
      message: `Executive report accessed by ${role}`,
    };
  }
}