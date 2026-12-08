import { Module } from '@nestjs/common';
import { ProgressController } from './progress.controller.js';
import { ProgressService } from './progress.service.js';
import { NotificationListener } from './notification.listener.js';

@Module({
  controllers: [ProgressController],
  providers: [ProgressService, NotificationListener],
})
export class EventsModule {}