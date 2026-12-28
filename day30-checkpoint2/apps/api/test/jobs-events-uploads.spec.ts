import { UploadStatus, UserRole } from '@cpt/types';
import type { EventEmitter2 } from '@nestjs/event-emitter';
import { JwtService } from '@nestjs/jwt';
import type { Upload } from '@tus/server';
import type { Job, Queue } from 'bullmq';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { DataSource, Repository } from 'typeorm';
import type { PiiSafeLogger } from '../src/common/logger/pii-safe.logger';
import { MinioService } from '../src/common/storage/minio.service';
import type {
  ActivityEventEntity,
  ProgressPhotoEntity,
  ProjectEntity,
} from '../src/database/entities';
import { ActivityController } from '../src/events/activity.controller';
import { ActivityEventListener } from '../src/events/activity.listener';
import { HealthController } from '../src/health/health.controller';
import { JobsController } from '../src/jobs/jobs.controller';
import { ProgressJobsProcessor } from '../src/jobs/progress-jobs.processor';
import { TusUploadService } from '../src/uploads/tus-upload.service';
import { UploadsController } from '../src/uploads/uploads.controller';

const mockS3Send = jest.fn();
jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn().mockImplementation(() => ({ send: mockS3Send })),
  S3: jest.fn().mockImplementation(() => ({ send: mockS3Send })),
  HeadBucketCommand: jest.fn((input: unknown) => ({ cmd: 'HeadBucket', input })),
  CreateBucketCommand: jest.fn((input: unknown) => ({ cmd: 'CreateBucket', input })),
  HeadObjectCommand: jest.fn((input: unknown) => ({ cmd: 'HeadObject', input })),
}));

const mockRedisPing = jest.fn();
const mockRedisDisconnect = jest.fn();
jest.mock('ioredis', () =>
  jest.fn().mockImplementation(() => ({
    ping: mockRedisPing,
    disconnect: mockRedisDisconnect,
  })),
);

describe('MinioService, BullMQ, EventEmitter, TusUploadService & HealthController', () => {
  const logger = { log: jest.fn(), error: jest.fn(), warn: jest.fn() } as unknown as PiiSafeLogger;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.JWT_SECRET = 'unit-test-access-secret';
  });

  it('ensures bucket, fetches object metadata, and pings MinIO', async () => {
    mockS3Send
      .mockRejectedValueOnce(new Error('NoSuchBucket'))
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ ETag: '"etag-1"', ContentLength: 2048, ContentType: 'image/png' })
      .mockResolvedValueOnce({});

    const minio = new MinioService();
    await minio.ensureBucket();
    const head = await minio.headObject('file-1');
    await minio.ping();

    expect(head).toEqual({ eTag: '"etag-1"', contentLength: 2048, contentType: 'image/png' });
    expect(mockS3Send).toHaveBeenCalledTimes(4);
  });

  it('processes upload and recalculate-project BullMQ jobs and reads queue stats', async () => {
    const photoRepo = {
      update: jest.fn().mockResolvedValue({}),
    } as unknown as Repository<ProgressPhotoEntity>;
    const projectRepo = {
      findOne: jest
        .fn()
        .mockResolvedValueOnce({
          id: 'p-1',
          towers: [{ floors: [{ progress: 80 }, { progress: 100 }] }],
        })
        .mockResolvedValueOnce(null),
    } as unknown as Repository<ProjectEntity>;
    const minio = {
      headObject: jest
        .fn()
        .mockResolvedValueOnce({ eTag: '"abc"', contentLength: 500 })
        .mockRejectedValueOnce(new Error('missing')),
    } as unknown as MinioService;

    const processor = new ProgressJobsProcessor(photoRepo, projectRepo, minio, logger);

    expect(
      await processor.process({
        name: 'process-upload',
        data: { photoId: 'ph-1', objectKey: 'obj-1', projectId: 'p-1' },
      } as Job),
    ).toEqual({ processed: true, photoId: 'ph-1' });

    await expect(
      processor.process({
        name: 'process-upload',
        data: { photoId: 'ph-2', objectKey: 'missing', projectId: 'p-1' },
      } as Job),
    ).rejects.toThrow('missing');
    expect(photoRepo.update).toHaveBeenLastCalledWith(
      { id: 'ph-2' },
      { status: UploadStatus.FAILED },
    );

    expect(
      await processor.process({
        name: 'recalculate-project',
        data: { projectId: 'p-1' },
      } as Job),
    ).toEqual({ projectId: 'p-1', overallProgress: 90 });

    expect(
      await processor.process({
        name: 'recalculate-project',
        data: { projectId: 'missing' },
      } as Job),
    ).toEqual({ projectId: 'missing', overallProgress: 0 });

    expect(await processor.process({ name: 'unknown', data: {} } as Job)).toEqual({
      ignored: true,
      name: 'unknown',
    });

    const queue = {
      getJobCounts: jest.fn().mockResolvedValue({
        waiting: 0,
        active: 0,
        completed: 2,
        failed: 0,
        delayed: 0,
      }),
      getCompleted: jest
        .fn()
        .mockResolvedValue([{ id: '1', name: 'process-upload', finishedOn: 12345 }]),
    } as unknown as Queue;

    const jobsCtrl = new JobsController(queue);
    const stats = await jobsCtrl.getStats();
    expect(stats.completed).toBe(2);
    expect(stats.recentCompleted[0].name).toBe('process-upload');
  });

  it('persists domain events and enqueues recalculate-project on floor updates', async () => {
    const now = new Date();
    const row: ActivityEventEntity = {
      id: 'ev-1',
      eventType: 'project.created',
      entityType: 'project',
      entityId: 'p-1',
      actorId: 'u-1',
      actorName: 'Priya',
      summary: 'Created NRQ-101',
      payload: null,
      createdAt: now,
    };
    const actRepo = {
      create: jest.fn((d: Partial<ActivityEventEntity>) => ({ ...row, ...d })),
      save: jest.fn(async (d: ActivityEventEntity) => d),
      find: jest.fn().mockResolvedValue([row]),
    } as unknown as Repository<ActivityEventEntity>;
    const queue = { add: jest.fn().mockResolvedValue({}) } as unknown as Queue;

    const listener = new ActivityEventListener(actRepo, queue, logger);
    const base = {
      entityType: 'project',
      entityId: 'p-1',
      actorId: 'u-1',
      actorName: 'Priya',
      summary: 'Action',
    };
    await listener.handleProjectCreated(base);
    await listener.handleProjectUpdated(base);
    await listener.handleProjectDeleted(base);
    await listener.handleTowerCreated(base);
    await listener.handleUploadCompleted(base);
    await listener.handleFloorUpdated({ ...base, payload: { projectId: 'p-1' } });

    expect(actRepo.save).toHaveBeenCalledTimes(6);
    expect(queue.add).toHaveBeenCalledWith(
      'recalculate-project',
      { projectId: 'p-1' },
      expect.any(Object),
    );

    const actCtrl = new ActivityController(actRepo);
    const recent = await actCtrl.getRecent();
    expect(recent).toHaveLength(1);
    expect(recent[0].summary).toBe('Created NRQ-101');
  });

  it('validates tus hooks, auth/metadata, records uploads, and serves controller routes', async () => {
    const now = new Date();
    const validUuid = '11111111-1111-4111-8111-111111111111';
    const photo: ProgressPhotoEntity = {
      id: 'ph-1',
      projectId: validUuid,
      floorId: null,
      tusUploadId: 'tus-123',
      fileName: 'slab.png',
      mimeType: 'image/png',
      sizeBytes: 1024,
      objectKey: 'tus-123',
      status: UploadStatus.PENDING,
      metadata: { uploadedBy: 'Ravi' },
      project: {} as ProjectEntity,
      createdAt: now,
    };
    const photoRepo = {
      create: jest.fn((d: Partial<ProgressPhotoEntity>) => ({ ...photo, ...d })),
      save: jest.fn(async (d: ProgressPhotoEntity) => d),
      find: jest.fn().mockResolvedValue([photo]),
    } as unknown as Repository<ProgressPhotoEntity>;
    const queue = { add: jest.fn().mockResolvedValue({}) } as unknown as Queue;
    const events = { emit: jest.fn() } as unknown as EventEmitter2;
    const jwt = new JwtService({});
    const minio = {
      bucket: 'cpt-uploads',
      endpoint: 'http://localhost:9000',
      accessKey: 'user',
      secretKey: 'pass',
    } as unknown as MinioService;

    const service = new TusUploadService(photoRepo, queue, jwt, minio, events, logger);
    const controller = new UploadsController(service);

    await expect(service.verifyAuthHeader(undefined)).rejects.toMatchObject({ status_code: 401 });
    await expect(service.verifyAuthHeader('Bearer invalid.jwt.here')).rejects.toMatchObject({
      status_code: 401,
    });

    const token = await jwt.signAsync(
      { sub: 'u-se', email: 'se@nirmaniq.com', name: 'Ravi', role: UserRole.SE, type: 'access' },
      { secret: process.env.JWT_SECRET, expiresIn: '5m' },
    );

    await service.onIncomingRequest({ method: 'OPTIONS', headers: {} } as IncomingMessage);
    await service.onIncomingRequest({
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
    } as IncomingMessage);

    const validUpload = {
      id: 'tus-123',
      size: 1024,
      metadata: {
        filename: 'slab.png',
        filetype: 'image/png',
        projectId: validUuid,
      },
    } as unknown as Upload;
    const fakeRes = {} as ServerResponse;
    expect(await service.onUploadCreate(fakeRes, validUpload)).toEqual({ res: fakeRes });

    expect(() =>
      service.validateUploadMetadata({
        ...validUpload,
        metadata: { filename: '../evil.png', filetype: 'image/png', projectId: validUuid },
      } as unknown as Upload),
    ).toThrow();
    expect(() =>
      service.validateUploadMetadata({
        ...validUpload,
        metadata: { filename: 'a.exe', filetype: 'application/x-msdownload', projectId: validUuid },
      } as unknown as Upload),
    ).toThrow();
    expect(() =>
      service.validateUploadMetadata({
        ...validUpload,
        metadata: { filename: 'a.png', filetype: 'image/png', projectId: 'not-uuid' },
      } as unknown as Upload),
    ).toThrow();
    expect(() =>
      service.validateUploadMetadata({
        ...validUpload,
        metadata: { filename: 'a.png', filetype: 'image/png', projectId: validUuid, floorId: 'bad' },
      } as unknown as Upload),
    ).toThrow();
    expect(() =>
      service.validateUploadMetadata({
        ...validUpload,
        size: 15 * 1024 * 1024,
      } as unknown as Upload),
    ).toThrow();

    expect(
      await service.onUploadFinish(
        { headers: { authorization: `Bearer ${token}` } } as IncomingMessage,
        fakeRes,
        validUpload,
      ),
    ).toEqual({ res: fakeRes });
    expect(events.emit).toHaveBeenCalledWith('upload.completed', expect.any(Object));
    expect(queue.add).toHaveBeenCalledWith('process-upload', expect.any(Object), expect.any(Object));

    expect(await controller.listAll()).toHaveLength(1);
    expect(await controller.listByProject(validUuid)).toHaveLength(1);

    const handleSpy = jest.spyOn(service, 'handle').mockResolvedValue();
    await controller.handleRoot({} as never, {} as never);
    await controller.handleChunk({} as never, {} as never);
    expect(handleSpy).toHaveBeenCalledTimes(2);
  });

  it('reports ok and degraded states in HealthController', async () => {
    const ds = {
      query: jest.fn().mockResolvedValueOnce([1]).mockRejectedValueOnce(new Error('db down')),
    } as unknown as DataSource;
    const minio = { ping: jest.fn().mockResolvedValue(undefined) } as unknown as MinioService;
    mockRedisPing.mockResolvedValue('PONG');

    const health = new HealthController(ds, minio);
    const ok = await health.check();
    expect(ok.status).toBe('ok');
    expect(ok.dependencies.database.status).toBe('up');
    expect(ok.dependencies.redis.status).toBe('up');
    expect(ok.dependencies.minio.status).toBe('up');

    const degraded = await health.check();
    expect(degraded.status).toBe('degraded');
    expect(degraded.dependencies.database.status).toBe('down');
  });
});
