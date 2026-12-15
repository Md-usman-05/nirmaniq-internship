import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { Test, type TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { UserRole } from '../auth/entities/user.entity.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import {
  clearTestUsers,
  createTestUser,
  TEST_JWT_SECRET,
  type TestUserContext,
} from '../test/helpers/create-test-user.helper.js';
import { Project, ProjectStatus } from './entities/project.entity.js';
import { ProjectController } from './project.controller.js';
import { ProjectService } from './project.service.js';

describe('ProjectController (HTTP Integration)', () => {
  let app: INestApplication;
  let saUser: TestUserContext;
  let pmUser: TestUserContext;
  let seUser: TestUserContext;
  let expiredUser: TestUserContext;

  const store = new Map<string, Project>();

  const inMemoryProjectRepo = {
    findOne: async ({ where }: { where: Partial<Project> }) => {
      for (const project of store.values()) {
        const matches = Object.entries(where).every(
          ([key, val]) => project[key as keyof Project] === val,
        );
        if (matches) return { ...project };
      }
      return null;
    },
    find: async ({ where }: { where?: Partial<Project> } = {}) => {
      let items = Array.from(store.values()).map((p) => ({ ...p }));
      if (where?.status) {
        items = items.filter((p) => p.status === where.status);
      }
      return items.sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
      );
    },
    create: (partial: Partial<Project>): Project => {
      const now = new Date();
      return {
        id: randomUUID(),
        code: partial.code ?? '',
        name: partial.name ?? '',
        location: partial.location ?? '',
        status: partial.status ?? ProjectStatus.PLANNING,
        budget: partial.budget ?? 0,
        createdAt: now,
        updatedAt: now,
      };
    },
    save: async (project: Project): Promise<Project> => {
      const saved: Project = {
        ...project,
        id: project.id || randomUUID(),
        updatedAt: new Date(),
      };
      store.set(saved.id, saved);
      return { ...saved };
    },
    remove: async (project: Project): Promise<Project> => {
      store.delete(project.id);
      return project;
    },
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: TEST_JWT_SECRET,
          signOptions: { expiresIn: 3600 },
        }),
      ],
      controllers: [ProjectController],
      providers: [
        ProjectService,
        JwtAuthGuard,
        RolesGuard,
        {
          provide: getRepositoryToken(Project),
          useValue: inMemoryProjectRepo,
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();

    // Use our reusable test helper instead of manual JWT boilerplate
    saUser = await createTestUser(UserRole.SA);
    pmUser = await createTestUser(UserRole.PM);
    seUser = await createTestUser(UserRole.SE);
    expiredUser = await createTestUser(UserRole.PM, { expiresIn: -10 });
  });

  beforeEach(() => {
    store.clear();
  });

  afterAll(async () => {
    clearTestUsers();
    await app.close();
  });

  // ---------------------------------------------------------------------------
  // 200 / 201 Success Flow (Full CRUD HTTP Lifecycle)
  // ---------------------------------------------------------------------------
  describe('200 / 201 — Authenticated CRUD flow', () => {
    it('POST /projects -> 201 Created (PM), then GET /projects -> 200 OK (SE)', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/projects')
        .set('Authorization', pmUser.authHeader)
        .send({
          code: 'NRQ-301',
          name: 'Skyline Tower A',
          location: 'Whitefield, Bangalore',
          status: ProjectStatus.ACTIVE,
          budget: 45000000,
        })
        .expect(201);

      expect(createRes.body.id).toBeDefined();
      expect(createRes.body.code).toBe('NRQ-301');

      const listRes = await request(app.getHttpServer())
        .get('/projects')
        .set('Authorization', seUser.authHeader)
        .expect(200);

      expect(listRes.body).toHaveLength(1);
      expect(listRes.body[0].name).toBe('Skyline Tower A');
    });

    it('POST /projects -> 201 Created when higher role (SA) accesses PM-protected route', async () => {
      const res = await request(app.getHttpServer())
        .post('/projects')
        .set('Authorization', saUser.authHeader)
        .send({
          code: 'NRQ-305',
          name: 'Super Admin Tower',
          location: 'Bangalore',
          budget: 80000000,
        })
        .expect(201);

      expect(res.body.code).toBe('NRQ-305');
    });

    it('GET /projects/:id, PATCH /projects/:id, DELETE /projects/:id -> 200 OK', async () => {
      const created = await request(app.getHttpServer())
        .post('/projects')
        .set('Authorization', pmUser.authHeader)
        .send({
          code: 'NRQ-302',
          name: 'Emerald Plaza',
          location: 'Hyderabad',
          budget: 20000000,
        })
        .expect(201);

      const projectId = created.body.id;

      const getRes = await request(app.getHttpServer())
        .get(`/projects/${projectId}`)
        .set('Authorization', pmUser.authHeader)
        .expect(200);
      expect(getRes.body.status).toBe(ProjectStatus.PLANNING);

      const patchRes = await request(app.getHttpServer())
        .patch(`/projects/${projectId}`)
        .set('Authorization', pmUser.authHeader)
        .send({ status: ProjectStatus.ACTIVE, budget: 25000000 })
        .expect(200);
      expect(patchRes.body.status).toBe(ProjectStatus.ACTIVE);
      expect(patchRes.body.budget).toBe(25000000);

      const deleteRes = await request(app.getHttpServer())
        .delete(`/projects/${projectId}`)
        .set('Authorization', pmUser.authHeader)
        .expect(200);
      expect(deleteRes.body).toEqual({ deleted: true, id: projectId });
    });
  });

  // ---------------------------------------------------------------------------
  // 400 Bad Request (ValidationPipe & Service Validation)
  // ---------------------------------------------------------------------------
  describe('400 — Bad Request (Validation)', () => {
    it('POST /projects -> 400 when DTO fields are missing or budget is negative', async () => {
      const res = await request(app.getHttpServer())
        .post('/projects')
        .set('Authorization', pmUser.authHeader)
        .send({ code: '', name: '', budget: -500 })
        .expect(400);

      expect(res.body.statusCode).toBe(400);
      expect(Array.isArray(res.body.message)).toBe(true);
    });

    it('GET /projects?status=INVALID -> 400 when status query param is invalid', async () => {
      await request(app.getHttpServer())
        .get('/projects?status=UNKNOWN_STATUS')
        .set('Authorization', pmUser.authHeader)
        .expect(400);
    });

    it('PATCH /projects/:id -> 400 when request body is empty', async () => {
      await request(app.getHttpServer())
        .patch('/projects/any-id')
        .set('Authorization', pmUser.authHeader)
        .send({})
        .expect(400);
    });
  });

  // ---------------------------------------------------------------------------
  // 401 Unauthorized (Missing, Invalid, or Expired JWT)
  // ---------------------------------------------------------------------------
  describe('401 — Unauthorized (JWT Auth)', () => {
    it('GET /projects -> 401 when Authorization header is missing', async () => {
      await request(app.getHttpServer()).get('/projects').expect(401);
    });

    it('GET /projects -> 401 when JWT token is tampered/invalid', async () => {
      await request(app.getHttpServer())
        .get('/projects')
        .set('Authorization', 'Bearer invalid.jwt.signature')
        .expect(401);
    });

    it('GET /projects -> 401 when JWT token is expired', async () => {
      await request(app.getHttpServer())
        .get('/projects')
        .set('Authorization', expiredUser.authHeader)
        .expect(401);
    });
  });

  // ---------------------------------------------------------------------------
  // 403 Forbidden (Insufficient Role in Hierarchy)
  // ---------------------------------------------------------------------------
  describe('403 — Forbidden (RBAC RolesGuard)', () => {
    it('POST /projects -> 403 when SE tries to create a project', async () => {
      const res = await request(app.getHttpServer())
        .post('/projects')
        .set('Authorization', seUser.authHeader)
        .send({
          code: 'NRQ-403',
          name: 'Unauthorized Tower',
          location: 'Bangalore',
          budget: 1000000,
        })
        .expect(403);

      expect(res.body.message).toMatch(/SE/i);
    });

    it('DELETE /projects/:id -> 403 when SE tries to delete a project', async () => {
      await request(app.getHttpServer())
        .delete('/projects/some-project-id')
        .set('Authorization', seUser.authHeader)
        .expect(403);
    });
  });

  // ---------------------------------------------------------------------------
  // 404 Not Found
  // ---------------------------------------------------------------------------
  describe('404 — Not Found', () => {
    it('GET /projects/:id -> 404 when project ID does not exist', async () => {
      const res = await request(app.getHttpServer())
        .get('/projects/non-existent-uuid')
        .set('Authorization', pmUser.authHeader)
        .expect(404);

      expect(res.body.statusCode).toBe(404);
    });

    it('PATCH /projects/:id -> 404 when updating a non-existent project', async () => {
      await request(app.getHttpServer())
        .patch('/projects/non-existent-uuid')
        .set('Authorization', pmUser.authHeader)
        .send({ name: 'Ghost Tower' })
        .expect(404);
    });

    it('DELETE /projects/:id -> 404 when deleting a non-existent project', async () => {
      await request(app.getHttpServer())
        .delete('/projects/non-existent-uuid')
        .set('Authorization', pmUser.authHeader)
        .expect(404);
    });
  });
});