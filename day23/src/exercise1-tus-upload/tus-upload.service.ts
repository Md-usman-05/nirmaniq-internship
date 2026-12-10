import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { S3Store } from '@tus/s3-store';
import { Server, type Upload } from '@tus/server';
import type { Queue } from 'bullmq';
import type {
  Request as ExpressRequest,
  Response as ExpressResponse,
} from 'express';
import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import {
  type EvidenceCategory,
  validateUploadMetadata,
} from './file-validation.js';
import { MinioStorageService } from './minio-storage.service.js';

export const FILE_PROCESSING_QUEUE = 'file-processing';

export type EvidenceStatus = 'queued' | 'processing' | 'processed' | 'failed';

export interface EvidenceRecord {
  uploadId: string;
  projectId: string;
  originalName: string;
  mimeType: string;
  extension: string;
  category: EvidenceCategory;
  sizeBytes: number;
  bucket: string;
  objectKey: string;
  downloadUrl: string;
  status: EvidenceStatus;
  jobId: string | null;
  thumbnailKey: string | null;
  thumbnailUrl: string | null;
  uploadedAt: string;
  processedAt: string | null;
}

export interface FileProcessingJobPayload {
  uploadId: string;
  projectId: string;
  objectKey: string;
  originalName: string;
  mimeType: string;
  category: EvidenceCategory;
}

@Injectable()
export class TusUploadService {
  private readonly logger = new Logger(TusUploadService.name);
  private readonly tusServer: Server;
  private readonly evidenceStore = new Map<string, EvidenceRecord>();
  private readonly projectContext = new AsyncLocalStorage<string>();

  constructor(
    private readonly minioStorage: MinioStorageService,
    @InjectQueue(FILE_PROCESSING_QUEUE)
    private readonly fileProcessingQueue: Queue<FileProcessingJobPayload>,
  ) {
    const datastore = new S3Store({
      partSize: 5 * 1024 * 1024,
      useTags: false,
      s3ClientConfig: this.minioStorage.getS3StoreConfig(),
    });

    this.tusServer = new Server({
      path: '/upload',
      datastore,
      maxSize: 15 * 1024 * 1024,

      namingFunction: (_req, metadata) => {
        const projectId = this.projectContext.getStore() ?? 'unknown';
        const safeProject = projectId.replace(/[^a-zA-Z0-9_-]/g, '');
        const ext = extname(metadata?.filename ?? '')
          .toLowerCase()
          .replace(/[^a-z0-9.]/g, '');
        return `${safeProject}__${randomUUID()}${ext}`;
      },

      generateUrl: (_req, { proto, host, id }) => {
        const projectId = this.projectContext.getStore() ?? 'unknown';
        return `${proto}://${host}/projects/${projectId}/evidence/upload/${id}`;
      },

      onUploadCreate: async (_req, upload: Upload) => {
        const projectId = this.projectContext.getStore() ?? 'unknown';
        const validated = validateUploadMetadata(upload.metadata, upload.size);

        this.logger.log(
          `[CREATE] project=${projectId} file="${validated.originalName}" mime=${validated.mimeType} size=${validated.sizeBytes}B`,
        );

        return {
          metadata: {
            ...upload.metadata,
            projectId,
            category: validated.category,
            contentType: validated.mimeType,
          },
        };
      },

      onUploadFinish: async (_req, upload: Upload) => {
        const projectId =
          upload.metadata?.projectId ??
          this.projectContext.getStore() ??
          'unknown';
        const originalName = upload.metadata?.filename ?? upload.id;
        const mimeType =
          upload.metadata?.filetype ??
          upload.metadata?.contentType ??
          'application/octet-stream';
        const category =
          (upload.metadata?.category as EvidenceCategory) ?? 'evidence';

        const downloadUrl = await this.minioStorage.getPresignedDownloadUrl(
          upload.id,
          originalName,
        );

        const record: EvidenceRecord = {
          uploadId: upload.id,
          projectId,
          originalName,
          mimeType,
          extension: extname(originalName).toLowerCase(),
          category,
          sizeBytes: upload.size ?? upload.offset,
          bucket: this.minioStorage.getBucketName(),
          objectKey: upload.id,
          downloadUrl,
          status: 'queued',
          jobId: null,
          thumbnailKey: null,
          thumbnailUrl: null,
          uploadedAt: new Date().toISOString(),
          processedAt: null,
        };

        this.evidenceStore.set(upload.id, record);

        // Enqueue background job into BullMQ ("file-processing")
        const job = await this.fileProcessingQueue.add(
          'generate-thumbnail',
          {
            uploadId: record.uploadId,
            projectId: record.projectId,
            objectKey: record.objectKey,
            originalName: record.originalName,
            mimeType: record.mimeType,
            category: record.category,
          },
          {
            attempts: 3,
            backoff: { type: 'exponential', delay: 1000 },
            removeOnComplete: 100,
          },
        );

        record.jobId = String(job.id);
        this.evidenceStore.set(upload.id, record);

        this.logger.log(
          `[COMPLETE] Stored in MinIO: ${record.bucket}/${record.objectKey} -> Enqueued BullMQ job #${record.jobId}`,
        );

        return {
          status_code: 200,
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(record),
        };
      },
    });
  }

  async handleUpload(
    projectId: string,
    req: ExpressRequest,
    res: ExpressResponse,
    fileId?: string,
  ): Promise<void> {
    req.url = fileId ? `/upload/${fileId}` : '/upload';
    await this.projectContext.run(projectId, () =>
      this.tusServer.handle(req, res),
    );
  }

  updateEvidenceStatus(
    uploadId: string,
    patch: Partial<
      Pick<
        EvidenceRecord,
        'status' | 'thumbnailKey' | 'thumbnailUrl' | 'processedAt'
      >
    >,
  ): EvidenceRecord | undefined {
    const existing = this.evidenceStore.get(uploadId);
    if (!existing) return undefined;

    const updated: EvidenceRecord = { ...existing, ...patch };
    this.evidenceStore.set(uploadId, updated);
    return updated;
  }

  async listProjectEvidence(projectId: string): Promise<EvidenceRecord[]> {
    const records = Array.from(this.evidenceStore.values()).filter(
      (r) => r.projectId === projectId,
    );

    return Promise.all(records.map((record) => this.withFreshUrls(record)));
  }

  async getEvidenceById(
    projectId: string,
    uploadId: string,
  ): Promise<EvidenceRecord> {
    const record = this.evidenceStore.get(uploadId);
    if (!record || record.projectId !== projectId) {
      throw new NotFoundException(
        `Evidence "${uploadId}" not found for project "${projectId}".`,
      );
    }

    return this.withFreshUrls(record);
  }

  private async withFreshUrls(record: EvidenceRecord): Promise<EvidenceRecord> {
    const downloadUrl = await this.minioStorage.getPresignedDownloadUrl(
      record.objectKey,
      record.originalName,
    );
    const thumbnailUrl = record.thumbnailKey
      ? await this.minioStorage.getPresignedDownloadUrl(
          record.thumbnailKey,
          `thumb-${record.originalName}.svg`,
        )
      : null;

    return { ...record, downloadUrl, thumbnailUrl };
  }
}