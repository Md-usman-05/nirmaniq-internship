import { UploadStatus, type ProgressPhotoItem } from '@cpt/types';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { S3Store } from '@tus/s3-store';
import { Server as TusServer, type Upload } from '@tus/server';
import type { Queue } from 'bullmq';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { Repository } from 'typeorm';
import type { JwtPayload } from '../auth/jwt-auth.guard';
import { PiiSafeLogger } from '../common/logger/pii-safe.logger';
import { MinioService } from '../common/storage/minio.service';
import { ProgressPhotoEntity } from '../database/entities';
import { PROGRESS_QUEUE } from '../jobs/progress-jobs.processor';

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
]);
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_FILENAME_REGEX = /^[a-zA-Z0-9._ -]+$/;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

@Injectable()
export class TusUploadService {
  private readonly tusServer: TusServer;

  constructor(
    @InjectRepository(ProgressPhotoEntity)
    private readonly photos: Repository<ProgressPhotoEntity>,
    @InjectQueue(PROGRESS_QUEUE) private readonly queue: Queue,
    private readonly jwtService: JwtService,
    private readonly minio: MinioService,
    private readonly events: EventEmitter2,
    private readonly logger: PiiSafeLogger,
  ) {
    const datastore = new S3Store({
      partSize: 5 * 1024 * 1024,
      s3ClientConfig: {
        bucket: this.minio.bucket,
        region: 'us-east-1',
        endpoint: this.minio.endpoint,
        forcePathStyle: true,
        credentials: {
          accessKeyId: this.minio.accessKey,
          secretAccessKey: this.minio.secretKey,
        },
      },
    });

    this.tusServer = new TusServer({
      path: '/files',
      datastore,
      respectForwardedHeaders: true,
      maxSize: MAX_UPLOAD_BYTES,
      onIncomingRequest: (req) => this.onIncomingRequest(req),
      onUploadCreate: (_req, res, upload) => this.onUploadCreate(res, upload),
      onUploadFinish: (req, res, upload) => this.onUploadFinish(req, res, upload),
    });
  }

  async onIncomingRequest(req: IncomingMessage): Promise<void> {
    if (req.method === 'OPTIONS') return;
    await this.verifyAuthHeader(req.headers.authorization);
  }

  async onUploadCreate(res: ServerResponse, upload: Upload): Promise<{ res: ServerResponse }> {
    this.validateUploadMetadata(upload);
    return { res };
  }

  async onUploadFinish(
    req: IncomingMessage,
    res: ServerResponse,
    upload: Upload,
  ): Promise<{ res: ServerResponse }> {
    const actor = await this.verifyAuthHeader(req.headers.authorization);
    await this.recordCompletedUpload(upload, actor);
    return { res };
  }

  async verifyAuthHeader(authHeader?: string): Promise<JwtPayload> {
    if (!authHeader?.startsWith('Bearer ')) {
      throw { status_code: 401, body: 'Missing Bearer token for upload.' };
    }
    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(authHeader.slice(7).trim(), {
        secret: process.env.JWT_SECRET,
      });
      if (payload.type !== 'access') {
        throw new Error('Invalid token type');
      }
      return payload;
    } catch {
      throw { status_code: 401, body: 'Invalid or expired upload token.' };
    }
  }

  validateUploadMetadata(upload: Upload): void {
    const meta = upload.metadata ?? {};
    const filename = meta.filename ?? '';
    const filetype = meta.filetype ?? '';
    const projectId = meta.projectId ?? '';
    const floorId = meta.floorId ?? '';

    if (!projectId || !UUID_REGEX.test(projectId)) {
      throw { status_code: 400, body: 'Valid projectId UUID is required in upload metadata.' };
    }
    if (floorId && !UUID_REGEX.test(floorId)) {
      throw { status_code: 400, body: 'floorId must be a valid UUID.' };
    }
    if (!filename || filename.includes('..') || !SAFE_FILENAME_REGEX.test(filename)) {
      throw { status_code: 400, body: 'Invalid or unsafe filename.' };
    }
    if (!ALLOWED_MIME_TYPES.has(filetype)) {
      throw { status_code: 400, body: `Unsupported filetype "${filetype}".` };
    }
    if ((upload.size ?? 0) > MAX_UPLOAD_BYTES) {
      throw { status_code: 413, body: 'Upload exceeds 10 MB maximum size.' };
    }
  }

  async recordCompletedUpload(upload: Upload, actor: JwtPayload): Promise<ProgressPhotoEntity> {
    const meta = upload.metadata ?? {};
    const saved = await this.photos.save(
      this.photos.create({
        projectId: meta.projectId ?? '',
        floorId: meta.floorId || null,
        tusUploadId: upload.id,
        fileName: meta.filename ?? upload.id,
        mimeType: meta.filetype ?? 'application/octet-stream',
        sizeBytes: upload.size ?? 0,
        objectKey: upload.id,
        status: UploadStatus.PENDING,
        metadata: { uploadedBy: actor.name },
      }),
    );

    this.events.emit('upload.completed', {
      entityType: 'photo',
      entityId: saved.id,
      actorId: actor.sub,
      actorName: actor.name,
      summary: `Uploaded site photo "${saved.fileName}"`,
      payload: { projectId: saved.projectId, photoId: saved.id },
    });

    await this.queue.add(
      'process-upload',
      { photoId: saved.id, objectKey: saved.objectKey, projectId: saved.projectId },
      { attempts: 3, backoff: { type: 'exponential', delay: 1000 } },
    );

    this.logger.log({ event: 'tus_upload_finished', photoId: saved.id }, 'TusUploadService');
    return saved;
  }

  async handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    await this.tusServer.handle(req, res);
  }

  async listByProject(projectId?: string): Promise<ProgressPhotoItem[]> {
    const rows = await this.photos.find({
      where: projectId ? { projectId } : {},
      order: { createdAt: 'DESC' },
      take: 50,
    });
    return rows.map((p) => ({
      id: p.id,
      projectId: p.projectId,
      floorId: p.floorId,
      tusUploadId: p.tusUploadId,
      fileName: p.fileName,
      mimeType: p.mimeType,
      sizeBytes: p.sizeBytes,
      objectKey: p.objectKey,
      status: p.status,
      metadata: p.metadata,
      createdAt: p.createdAt.toISOString(),
    }));
  }
}
