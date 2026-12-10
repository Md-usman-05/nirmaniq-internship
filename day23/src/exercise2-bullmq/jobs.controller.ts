import { InjectQueue } from '@nestjs/bullmq';
import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import type { Queue } from 'bullmq';
import { FILE_PROCESSING_QUEUE } from '../exercise1-tus-upload/tus-upload.service.js';

@Controller('jobs')
export class JobsController {
  constructor(
    @InjectQueue(FILE_PROCESSING_QUEUE)
    private readonly fileProcessingQueue: Queue,
  ) {}

  @Get('queue/stats')
  async getQueueStats() {
    const counts = await this.fileProcessingQueue.getJobCounts(
      'waiting',
      'active',
      'completed',
      'failed',
      'delayed',
    );
    return {
      queue: FILE_PROCESSING_QUEUE,
      counts,
    };
  }

  @Get(':jobId')
  async getJobStatus(@Param('jobId') jobId: string) {
    const job = await this.fileProcessingQueue.getJob(jobId);
    if (!job) {
      throw new NotFoundException(`Job #${jobId} not found.`);
    }

    const state = await job.getState();
    return {
      jobId: job.id,
      name: job.name,
      state,
      progress: job.progress,
      data: job.data,
      result: job.returnvalue ?? null,
      failedReason: job.failedReason ?? null,
    };
  }
}