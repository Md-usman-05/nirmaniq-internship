import type { ActivityEventItem } from '@cpt/types';
import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ActivityEventEntity } from '../database/entities';

@ApiTags('Activity')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('activity')
export class ActivityController {
  constructor(
    @InjectRepository(ActivityEventEntity)
    private readonly activities: Repository<ActivityEventEntity>,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get latest 20 audit trail events captured by EventEmitter' })
  @ApiOkResponse({ description: 'Recent domain activity events.' })
  async getRecent(): Promise<ActivityEventItem[]> {
    const items = await this.activities.find({
      order: { createdAt: 'DESC' },
      take: 20,
    });
    return items.map((e) => ({
      id: e.id,
      eventType: e.eventType,
      entityType: e.entityType,
      entityId: e.entityId,
      actorId: e.actorId,
      actorName: e.actorName,
      summary: e.summary,
      payload: e.payload,
      createdAt: e.createdAt.toISOString(),
    }));
  }
}
