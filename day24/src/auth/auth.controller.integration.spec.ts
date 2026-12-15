import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { Test, type TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import {
  clearTestUsers,
  createTestUser,
  inMemoryTestUserRepo,
  TEST_JWT_SECRET,
} from '../test/helpers/create-test-user.helper.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { RefreshToken } from './entities/refresh-token.entity.js';
import { User, UserRole } from './entities/user.entity.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { RolesGuard } from './guards/roles.guard.js';

describe('AuthController (HTTP Integration with createTestUser helper)', () => {
  let app: INestApplication;

  const refreshStore = new Map<string, RefreshToken>();
  const inMemoryRefreshRepo = {
    findOne: async ({ where }: { where: Partial<RefreshToken> }) => {
      for (const token of refreshStore.values()) {
        const matches = Object.entries(where).every(
          ([k, v]) => token[k as keyof RefreshToken] === v,
        );
        if (matches) return { ...token };
      }
      return null;
    },
    create: (partial: Partial<RefreshToken>) => partial as RefreshToken,
    save: async (token: RefreshToken) => {
      refreshStore.set(token.id, { ...token });
      return token;
    },
    update: async () => ({ affected: 1 }),
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: TEST_JWT_SECRET,
          signOptions: { expiresIn: 3600 },
        }),
      ],
      controllers: [AuthController],
      providers: [
        AuthService,
        JwtAuthGuard,
        RolesGuard,
        { provide: getRepositoryToken(User), useValue: inMemoryTestUserRepo },
        {
          provide: getRepositoryToken(RefreshToken),
          useValue: inMemoryRefreshRepo,
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
    await app.init();
  });

  beforeEach(() => {
    clearTestUsers();
    refreshStore.clear();
  });

  afterAll(async () => {
    clearTestUsers();
    await app.close();
  });

  it('GET /auth/me -> 200 OK using JWT returned by createTestUser(PM)', async () => {
    const pm = await createTestUser(UserRole.PM);

    const res = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', pm.authHeader)
      .expect(200);

    expect(res.body.sub).toBe(pm.user.id);
    expect(res.body.email).toBe(pm.user.email);
    expect(res.body.role).toBe(UserRole.PM);
  });

  it('POST /auth/login -> 200 OK logging in with user created by createTestUser(SE)', async () => {
    const se = await createTestUser(UserRole.SE);

    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: se.user.email,
        password: se.plainPassword,
      })
      .expect(200);

    expect(res.body.user.id).toBe(se.user.id);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
  });

  it('GET /auth/admin-audit -> 403 for PM, 200 for SA created via createTestUser()', async () => {
    const pm = await createTestUser(UserRole.PM);
    const sa = await createTestUser(UserRole.SA);

    // PM is below SA -> 403 Forbidden
    await request(app.getHttpServer())
      .get('/auth/admin-audit')
      .set('Authorization', pm.authHeader)
      .expect(403);

    // SA meets required role -> 200 OK
    const res = await request(app.getHttpServer())
      .get('/auth/admin-audit')
      .set('Authorization', sa.authHeader)
      .expect(200);

    expect(res.body.accessedBy).toBe(sa.user.email);
    expect(res.body.role).toBe(UserRole.SA);
  });

  it('GET /auth/me -> 401 when token from createTestUser() is expired', async () => {
    const expired = await createTestUser(UserRole.PE, { expiresIn: -10 });

    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', expired.authHeader)
      .expect(401);
  });
});