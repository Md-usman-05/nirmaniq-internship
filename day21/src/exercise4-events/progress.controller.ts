import { Body, Controller, Post } from '@nestjs/common';
import { ProgressService } from './progress.service.js';
import { ProgressCreatedEvent } from './progress-created.event.js';

@Controller('progress')
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  @Post()
  create(@Body() body: ProgressCreatedEvent) {
    return this.progressService.createProgress(body);
  }
}