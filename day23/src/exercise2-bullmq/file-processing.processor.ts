import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { MinioStorageService } from '../exercise1-tus-upload/minio-storage.service.js';
import {
  FILE_PROCESSING_QUEUE,
  type FileProcessingJobPayload,
  TusUploadService,
} from '../exercise1-tus-upload/tus-upload.service.js';

@Processor(FILE_PROCESSING_QUEUE, { concurrency: 2 })
export class FileProcessingProcessor extends WorkerHost {
  private readonly logger = new Logger(FileProcessingProcessor.name);

  constructor(
    private readonly tusUploadService: TusUploadService,
    private readonly minioStorage: MinioStorageService,
  ) {
    super();
  }

  async process(job: Job<FileProcessingJobPayload>) {
    const { uploadId, projectId, originalName, mimeType, category } = job.data;

    this.logger.log(
      `[WORKER START] Job #${job.id} (${job.name}) -> processing "${originalName}" for project=${projectId}`,
    );

    this.tusUploadService.updateEvidenceStatus(uploadId, {
      status: 'processing',
    });
    await job.updateProgress(25);

    // Simulate background thumbnail extraction / transcoding work (1.5s)
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await job.updateProgress(60);

    // Generate a lightweight SVG thumbnail and store it in MinIO
    const thumbnailKey = `thumbnails/${uploadId}.svg`;
    const svgThumb = this.buildPreviewSvg(originalName, category, mimeType);
    await this.minioStorage.uploadBuffer(
      thumbnailKey,
      Buffer.from(svgThumb, 'utf-8'),
      'image/svg+xml',
    );

    const thumbnailUrl = await this.minioStorage.getPresignedDownloadUrl(
      thumbnailKey,
      `thumb-${originalName}.svg`,
    );

    const processedAt = new Date().toISOString();
    this.tusUploadService.updateEvidenceStatus(uploadId, {
      status: 'processed',
      thumbnailKey,
      thumbnailUrl,
      processedAt,
    });

    await job.updateProgress(100);

    return {
      uploadId,
      status: 'processed',
      thumbnailKey,
      processedAt,
    };
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job<FileProcessingJobPayload>) {
    this.logger.log(
      `[WORKER COMPLETED] Job #${job.id} -> file "${job.data.originalName}" marked as processed.`,
    );
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<FileProcessingJobPayload> | undefined, err: Error) {
    this.logger.error(
      `[WORKER FAILED] Job #${job?.id} -> ${err.message}`,
    );
    if (job?.data?.uploadId) {
      this.tusUploadService.updateEvidenceStatus(job.data.uploadId, {
        status: 'failed',
      });
    }
  }

  private buildPreviewSvg(
    filename: string,
    category: string,
    mimeType: string,
  ): string {
    const safeName = filename.replace(/[<>&"]/g, '');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
  <rect width="320" height="180" rx="12" fill="#0f172a"/>
  <text x="20" y="52" fill="#38bdf8" font-family="Arial, sans-serif" font-size="14" font-weight="bold">NIRMANIQ THUMBNAIL</text>
  <text x="20" y="95" fill="#f8fafc" font-family="Arial, sans-serif" font-size="16">${safeName}</text>
  <text x="20" y="130" fill="#94a3b8" font-family="Arial, sans-serif" font-size="12">${category.toUpperCase()} | ${mimeType}</text>
</svg>`;
  }
}