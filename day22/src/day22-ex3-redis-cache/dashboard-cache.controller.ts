import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { DashboardCacheService } from './dashboard-cache.service.js';

@Controller('dashboard')
export class DashboardCacheController {
  constructor(private readonly dashboardService: DashboardCacheService) {}

  @Get(':tenantId/stats')
  getStats(@Param('tenantId') tenantId: string) {
    return this.dashboardService.getDashboardStats(tenantId);
  }

  @Post('progress-entries')
  createProgressEntry(
    @Body()
    body: {
      floorId: string;
      reportedById: string;
      activity: string;
      percentage: number;
    },
  ) {
    return this.dashboardService.createProgressEntry(body);
  }

  @Get(':tenantId/demo-ids')
  getDemoIds(@Param('tenantId') tenantId: string) {
    return this.dashboardService.getDemoIds(tenantId);
  }
}