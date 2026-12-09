import { Controller, Get, Param, Post } from '@nestjs/common';
import { ProjectQueryService } from './project-query.service.js';

@Controller('projects')
export class ProjectQueryController {
  constructor(private readonly projectQueryService: ProjectQueryService) {}

  @Post('seed')
  seed() {
    return this.projectQueryService.seedSampleData();
  }

  @Get('tenant/:tenantId/overview')
  getTenantOverview(@Param('tenantId') tenantId: string) {
    return this.projectQueryService.getTenantProjectsOverview(tenantId);
  }
}