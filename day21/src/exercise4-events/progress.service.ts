import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PiiSafeLogger } from '../exercise1-pii-logger/pii-safe-logger.service.js';
import { ProgressCreatedEvent } from './progress-created.event.js';

@Injectable()
export class ProgressService {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly logger: PiiSafeLogger,
  ) {}

  createProgress(dto: ProgressCreatedEvent) {
    const entry = {
      id: `prog-${Date.now()}`,
      ...dto,
      createdAt: new Date().toISOString(),
    };

    this.logger.log(
      `Progress entry created for Tower ${dto.tower}, Floor ${dto.floor} (${dto.percentage}%)`,
      ProgressService.name,
    );

    // Emit decoupled domain event
    this.eventEmitter.emit('progress.created', dto);

    return entry;
  }
}