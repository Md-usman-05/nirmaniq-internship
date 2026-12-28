import type { JsonRecord } from '@cpt/types';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import type { Queue } from 'bullmq';
import { Repository } from 'typeorm';
import { PiiSafeLogger } from '../common/logger/pii-safe.logger';
import { ActivityEventEntity } from '../database/entities';
import { PROGRESS_QUEUE } from '../jobs/progress-jobs.processor';

export interface DomainEventPayload {
  entityType: string;
  entityId: string;
  actorId: string | null;
  actorName: string;
  summary: string;
  payload?: JsonRecord;
}

@Injectable()
export class ActivityEventListener {
  constructor(
    @InjectRepository(ActivityEventEntity)
    private readonly activities: Repository<ActivityEventEntity>,
    @InjectQueue(PROGRESS_QUEUE) private readonly queue: Queue,
    private readonly logger: PiiSafeLogger,
  ) {}

  private async record(eventType: string, event: DomainEventPayload): Promise<void> {
    await this.activities.save(
      this.activities.create({
        eventType,
        entityType: event.entityType,
        entityId: event.entityId,
        actorId: event.actorId,
        actorName: event.actorName,
        summary: event.summary,
        payload: event.payload ?? null,
      }),
    );
    this.logger.log({ eventType, summary: event.summary }, 'ActivityEventListener');
  }

  @OnEvent('project.created')
  handleProjectCreated(event: DomainEventPayload): Promise<void> {
    return this.record('project.created', event);
  }

  @OnEvent('project.updated')
  handleProjectUpdated(event: DomainEventPayload): Promise<void> {
    return this.record('project.updated', event);
  }

  @OnEvent('project.deleted')
  handleProjectDeleted(event: DomainEventPayload): Promise<void> {
    return this.record('project.deleted', event);
  }

  @OnEvent('tower.created')
  handleTowerCreated(event: DomainEventPayload): Promise<void> {
    return this.record('tower.created', event);
  }

  @OnEvent('floor.progress.updated')
  async handleFloorUpdated(event: DomainEventPayload): Promise<void> {
    await this.record('floor.progress.updated', event);
    const projectId = event.payload?.projectId;
    if (typeof projectId === 'string') {
      await this.queue.add(
        'recalculate-project',
        { projectId },
        { attempts: 3, backoff: { type: 'exponential', delay: 1000 } },
      );
    }
  }

  @OnEvent('upload.completed')
  handleUploadCompleted(event: DomainEventPayload): Promise<void> {
    return this.record('upload.completed', event);
  }
}
