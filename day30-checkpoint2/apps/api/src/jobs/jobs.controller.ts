import { UserRole, type JobQueueStats } from '@cpt/types';
import { InjectQueue } from '@nestjs/bullmq';
import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Queue } from 'bullmq';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { PROGRESS_QUEUE } from './progress-jobs.processor';

@ApiTags('Jobs')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.PM)
@Controller('jobs')
export class JobsController {
  constructor(@InjectQueue(PROGRESS_QUEUE) private readonly queue: Queue) {}

  @Get('stats')
  @ApiOperation({ summary: 'Inspect BullMQ progress-jobs queue metrics (ADMIN/PM only)' })
  @ApiOkResponse({ description: 'Queue job counts and recent completed jobs.' })
  async getStats(): Promise<JobQueueStats> {
    const counts = await this.queue.getJobCounts(
      'waiting',
      'active',
      'completed',
      'failed',
      'delayed',
    );
    const completed = await this.queue.getCompleted(0, 4);
    return {
      queue: PROGRESS_QUEUE,
      waiting: counts.waiting ?? 0,
      active: counts.active ?? 0,
      completed: counts.completed ?? 0,
      failed: counts.failed ?? 0,
      delayed: counts.delayed ?? 0,
      recentCompleted: completed.map((j) => ({
        id: String(j.id ?? ''),
        name: j.name,
        finishedOn: j.finishedOn ?? null,
      })),
    };
  }
}
