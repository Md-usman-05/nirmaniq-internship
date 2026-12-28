import {
  CreateBucketCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Injectable } from '@nestjs/common';

export interface MinioObjectInfo {
  eTag?: string;
  contentLength?: number;
  contentType?: string;
}

@Injectable()
export class MinioService {
  readonly bucket: string;
  readonly endpoint: string;
  readonly accessKey: string;
  readonly secretKey: string;
  private readonly client: S3Client;

  constructor() {
    this.bucket = process.env.MINIO_BUCKET ?? 'cpt-uploads';
    this.endpoint = process.env.MINIO_ENDPOINT ?? 'http://localhost:9000';
    this.accessKey = process.env.MINIO_ACCESS_KEY ?? 'cpt_minio_user';
    this.secretKey = process.env.MINIO_SECRET_KEY ?? 'cpt_minio_password';

    this.client = new S3Client({
      region: 'us-east-1',
      endpoint: this.endpoint,
      forcePathStyle: true,
      credentials: {
        accessKeyId: this.accessKey,
        secretAccessKey: this.secretKey,
      },
    });
  }

  async ensureBucket(): Promise<void> {
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }));
    } catch {
      await this.client.send(new CreateBucketCommand({ Bucket: this.bucket }));
    }
  }

  async headObject(key: string): Promise<MinioObjectInfo> {
    const out = await this.client.send(
      new HeadObjectCommand({ Bucket: this.bucket, Key: key }),
    );
    return {
      eTag: out.ETag,
      contentLength: out.ContentLength,
      contentType: out.ContentType,
    };
  }

  async ping(): Promise<void> {
    await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }));
  }
}
