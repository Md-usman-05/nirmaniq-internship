import { UploadStatus } from '@cpt/types';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { InjectRepository } from '@nestjs/typeorm';
import type { Job } from 'bullmq';
import { Repository } from 'typeorm';
import { PiiSafeLogger } from '../common/logger/pii-safe.logger';
import { MinioService } from '../common/storage/minio.service';
import { ProgressPhotoEntity, ProjectEntity } from '../database/entities';

export const PROGRESS_QUEUE = 'progress-jobs';

export interface ProcessUploadJobData {
  photoId: string;
  objectKey: string;
  projectId: string;
}

export interface RecalculateProjectJobData {
  projectId: string;
}

@Processor(PROGRESS_QUEUE)
export class ProgressJobsProcessor extends WorkerHost {
  constructor(
    @InjectRepository(ProgressPhotoEntity)
    private readonly photos: Repository<ProgressPhotoEntity>,
    @InjectRepository(ProjectEntity)
    private readonly projects: Repository<ProjectEntity>,
    private readonly minio: MinioService,
    private readonly logger: PiiSafeLogger,
  ) {
    super();
  }

  async process(job: Job<ProcessUploadJobData | RecalculateProjectJobData>): Promise<unknown> {
    if (job.name === 'process-upload') {
      const data = job.data as ProcessUploadJobData;
      try {
        const head = await this.minio.headObject(data.objectKey);
        await this.photos.update(
          { id: data.photoId },
          {
            status: UploadStatus.PROCESSED,
            metadata: {
              eTag: head.eTag ?? null,
              verifiedBytes: head.contentLength ?? null,
              processedAt: new Date().toISOString(),
            },
          },
        );
        this.logger.log(
          { job: job.name, photoId: data.photoId, status: UploadStatus.PROCESSED },
          'ProgressJobsProcessor',
        );
        return { processed: true, photoId: data.photoId };
      } catch (err: unknown) {
        await this.photos.update({ id: data.photoId }, { status: UploadStatus.FAILED });
        this.logger.error(
          { job: job.name, photoId: data.photoId, err },
          undefined,
          'ProgressJobsProcessor',
        );
        throw err;
      }
    }

    if (job.name === 'recalculate-project') {
      const data = job.data as RecalculateProjectJobData;
      const project = await this.projects.findOne({
        where: { id: data.projectId },
        relations: { towers: { floors: true } },
      });
      const floors = (project?.towers ?? []).flatMap((t) => t.floors ?? []);
      const avg =
        floors.length === 0
          ? 0
          : Math.round(floors.reduce((sum, f) => sum + f.progress, 0) / floors.length);
      this.logger.log(
        { job: job.name, projectId: data.projectId, overallProgress: avg },
        'ProgressJobsProcessor',
      );
      return { projectId: data.projectId, overallProgress: avg };
    }

    return { ignored: true, name: job.name };
  }
}
