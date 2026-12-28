import 'dotenv/config';
import { ProjectStatus, UploadStatus } from '@cpt/types';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import express, { type NextFunction, type Request, type Response } from 'express';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { GlobalExceptionFilter } from '../src/common/filters/http-exception.filter';
import { PiiSafeLogger } from '../src/common/logger/pii-safe.logger';

describe('Construction Progress Tracker — Full Stack Integration', () => {
  let app: INestApplication;
  let pmToken = '';
  let seToken = '';
  let createdProjectId = '';
  let createdFloorId = '';

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'integration-test-jwt-secret-64chars';
    process.env.JWT_REFRESH_SECRET =
      process.env.JWT_REFRESH_SECRET ?? 'integration-test-refresh-secret-64chars';

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication({ bodyParser: false });
    const logger = app.get(PiiSafeLogger);

    const jsonParser = express.json({ limit: '2mb' });
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/files')) return next();
      return jsonParser(req, res, next);
    });

    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    app.useGlobalFilters(new GlobalExceptionFilter(logger));
    await app.init();
  });

  afterAll(async () => {
    if (createdProjectId && pmToken) {
      await request(app.getHttpServer())
        .delete(`/projects/${createdProjectId}`)
        .set('Authorization', `Bearer ${pmToken}`);
    }
    await new Promise((r) => setTimeout(r, 200));
    await app.close();
  });

  it('GET /health reports database, redis, and minio up', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.dependencies.database.status).toBe('up');
    expect(res.body.dependencies.redis.status).toBe('up');
    expect(res.body.dependencies.minio.status).toBe('up');
  });

  it('authenticates PM and SE users, refreshes tokens, and verifies /auth/me', async () => {
    const pmLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'pm@nirmaniq.com', password: 'Manager@123' })
      .expect(200);
    pmToken = pmLogin.body.accessToken;

    const seLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'se@nirmaniq.com', password: 'Engineer@123' })
      .expect(200);
    seToken = seLogin.body.accessToken;

    const refreshed = await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refreshToken: pmLogin.body.refreshToken })
      .expect(200);
    expect(refreshed.body.accessToken).toBeTruthy();

    const me = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${seToken}`)
      .expect(200);
    expect(me.body.role).toBe('SE');
  });

  it('enforces RBAC (403 for SE on create/delete), CRUD, pagination, SQLi safety & 409/400', async () => {
    const uniqueCode = `INT-${Date.now().toString().slice(-5)}`;

    await request(app.getHttpServer())
      .post('/projects')
      .set('Authorization', `Bearer ${seToken}`)
      .send({
        code: uniqueCode,
        name: 'Blocked Site',
        location: 'Bengaluru',
        clientName: 'Client',
        budget: 1000000,
      })
      .expect(403);

    const created = await request(app.getHttpServer())
      .post('/projects')
      .set('Authorization', `Bearer ${pmToken}`)
      .send({
        code: uniqueCode,
        name: 'Integration Plaza',
        location: 'Whitefield, Bengaluru',
        clientName: 'NirmanIQ QA',
        status: ProjectStatus.ACTIVE,
        budget: 25000000,
      })
      .expect(201);
    createdProjectId = created.body.id;

    await request(app.getHttpServer())
      .post('/projects')
      .set('Authorization', `Bearer ${pmToken}`)
      .send({
        code: uniqueCode,
        name: 'Duplicate',
        location: 'Bengaluru',
        clientName: 'Client',
        budget: 1000,
      })
      .expect(409);

    await request(app.getHttpServer())
      .get('/projects/not-a-uuid')
      .set('Authorization', `Bearer ${pmToken}`)
      .expect(400);

    const sqli = await request(app.getHttpServer())
      .get('/projects')
      .query({ search: "' OR '1'='1" })
      .set('Authorization', `Bearer ${pmToken}`)
      .expect(200);
    expect(sqli.body.data).toHaveLength(0);

    await request(app.getHttpServer())
      .delete(`/projects/${createdProjectId}`)
      .set('Authorization', `Bearer ${seToken}`)
      .expect(403);
  });

  it('creates tower, lets SE update floor progress, emits activity, and runs BullMQ', async () => {
    const towerRes = await request(app.getHttpServer())
      .post(`/projects/${createdProjectId}/towers`)
      .set('Authorization', `Bearer ${pmToken}`)
      .send({ code: 'T1', name: 'Main Tower', totalFloors: 2 })
      .expect(201);
    createdFloorId = towerRes.body.floors[0].id;

    const floorRes = await request(app.getHttpServer())
      .patch(`/floors/${createdFloorId}/progress`)
      .set('Authorization', `Bearer ${seToken}`)
      .send({ progress: 80, notes: 'Slab poured' })
      .expect(200);
    expect(floorRes.body.progress).toBe(80);
    expect(floorRes.body.status).toBe('IN_PROGRESS');

    const activity = await request(app.getHttpServer())
      .get('/activity')
      .set('Authorization', `Bearer ${pmToken}`)
      .expect(200);
    expect(activity.body.length).toBeGreaterThan(0);

    const jobs = await request(app.getHttpServer())
      .get('/jobs/stats')
      .set('Authorization', `Bearer ${pmToken}`)
      .expect(200);
    expect(jobs.body.queue).toBe('progress-jobs');
  });

  it('completes a resumable tus.io upload to MinIO and BullMQ marks it PROCESSED', async () => {
    const pngBytes = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
      'hex',
    );
    const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');
    const metadata = [
      `filename ${b64('floor1-proof.png')}`,
      `filetype ${b64('image/png')}`,
      `projectId ${b64(createdProjectId)}`,
      `floorId ${b64(createdFloorId)}`,
    ].join(',');

    const createRes = await request(app.getHttpServer())
      .post('/files')
      .set('Authorization', `Bearer ${seToken}`)
      .set('Tus-Resumable', '1.0.0')
      .set('Upload-Length', String(pngBytes.length))
      .set('Upload-Metadata', metadata)
      .expect(201);

    const location = createRes.headers.location as string;
    const uploadPath = new URL(location, 'http://localhost').pathname;

    await request(app.getHttpServer())
      .patch(uploadPath)
      .set('Authorization', `Bearer ${seToken}`)
      .set('Tus-Resumable', '1.0.0')
      .set('Upload-Offset', '0')
      .set('Content-Type', 'application/offset+octet-stream')
      .send(pngBytes)
      .expect(204);

    let processed = false;
    for (let i = 0; i < 15; i++) {
      const photosRes = await request(app.getHttpServer())
        .get(`/projects/${createdProjectId}/photos`)
        .set('Authorization', `Bearer ${pmToken}`)
        .expect(200);
      if (photosRes.body[0]?.status === UploadStatus.PROCESSED) {
        processed = true;
        break;
      }
      await new Promise((r) => setTimeout(r, 300));
    }
    expect(processed).toBe(true);
  });
});
