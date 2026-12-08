import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { PiiSafeLogger } from '../exercise1-pii-logger/pii-safe-logger.service.js';
import { ProgressCreatedEvent } from './progress-created.event.js';

@Injectable()
export class NotificationListener {
  constructor(private readonly logger: PiiSafeLogger) {}

  @OnEvent('progress.created', { async: true })
  handleProgressCreated(event: ProgressCreatedEvent) {
    this.logger.log(
      `PE notified about new progress on Tower ${event.tower}, Floor ${event.floor}.`,
      NotificationListener.name,
    );
  }
}