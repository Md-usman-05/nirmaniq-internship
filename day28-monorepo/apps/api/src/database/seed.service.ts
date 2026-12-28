import { ProjectStatus } from '@training/types';
import {
  CreateBucketCommand,
  HeadBucketCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Project } from '../projects/entities/project.entity.js';

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.seedProjects();
    await this.ensureMinioBucket();
  }

  private async seedProjects(): Promise<void> {
    const existingCount = await this.projectRepository.count();
    if (existingCount > 0) {
      this.logger.log(
        `Seed skipped: ${existingCount} project(s) already exist in PostgreSQL.`,
      );
      return;
    }

    const seedRecords = this.projectRepository.create([
      {
        code: 'NRQ-101',
        name: 'Skyline Tower A',
        location: 'Whitefield, Bangalore',
        status: ProjectStatus.ACTIVE,
        budget: '45000000.00',
      },
      {
        code: 'NRQ-102',
        name: 'Emerald Commercial Hub',
        location: 'HITEC City, Hyderabad',
        status: ProjectStatus.PLANNING,
        budget: '32000000.00',
      },
      {
        code: 'NRQ-103',
        name: 'Marina Residency Phase II',
        location: 'OMR, Chennai',
        status: ProjectStatus.ACTIVE,
        budget: '61500000.00',
      },
    ]);

    await this.projectRepository.save(seedRecords);
    this.logger.log(
      `Seed complete: inserted ${seedRecords.length} initial NirmanIQ projects.`,
    );
  }

  private async ensureMinioBucket(): Promise<void> {
    const endpoint = process.env.MINIO_ENDPOINT ?? 'http://minio:9000';
    const bucket = process.env.MINIO_BUCKET ?? 'nirmaniq-uploads';

    const s3 = new S3Client({
      region: 'us-east-1',
      endpoint,
      forcePathStyle: true, // Required for MinIO path-style S3 URLs
      credentials: {
        accessKeyId: process.env.MINIO_ACCESS_KEY ?? 'minioadmin',
        secretAccessKey: process.env.MINIO_SECRET_KEY ?? 'minioadmin123',
      },
    });

    try {
      await s3.send(new HeadBucketCommand({ Bucket: bucket }));
      this.logger.log(`MinIO bucket "${bucket}" verified.`);
    } catch {
      try {
        await s3.send(new CreateBucketCommand({ Bucket: bucket }));
        this.logger.log(`MinIO bucket "${bucket}" created automatically.`);
      } catch (err: unknown) {
        this.logger.warn(
          `Could not initialize MinIO bucket "${bucket}": ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      }
    } finally {
      s3.destroy();
    }
  }
}
