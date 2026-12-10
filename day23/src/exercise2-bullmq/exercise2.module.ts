import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { Exercise1Module } from '../exercise1-tus-upload/exercise1.module.js';
import { FILE_PROCESSING_QUEUE } from '../exercise1-tus-upload/tus-upload.service.js';
import { FileProcessingProcessor } from './file-processing.processor.js';
import { JobsController } from './jobs.controller.js';

@Module({
  imports: [
    Exercise1Module,
    BullModule.registerQueue({
      name: FILE_PROCESSING_QUEUE,
    }),
  ],
  controllers: [JobsController],
  providers: [FileProcessingProcessor],
})
export class Exercise2Module {}