import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { EvidenceUploadController } from './evidence-upload.controller.js';
import { MinioStorageService } from './minio-storage.service.js';
import {
  FILE_PROCESSING_QUEUE,
  TusUploadService,
} from './tus-upload.service.js';

@Module({
  imports: [
    BullModule.registerQueue({
      name: FILE_PROCESSING_QUEUE,
    }),
  ],
  controllers: [EvidenceUploadController],
  providers: [MinioStorageService, TusUploadService],
  exports: [MinioStorageService, TusUploadService],
})
export class Exercise1Module {}