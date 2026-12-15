import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { User, UserRole } from '../../auth/entities/user.entity.js';

export const TEST_JWT_SECRET = 'nirmaniq-day24-integration-secret';

export interface CreateTestUserOptions {
  name?: string;
  email?: string;
  password?: string;
  expiresIn?: number; // seconds (use negative e.g. -10 to generate an expired JWT)
  jwtService?: JwtService;
}

export interface TestUserContext {
  user: User;
  token: string;
  authHeader: string;
  plainPassword: string;
}

// Shared in-memory user store for integration tests
export const testUserStore = new Map<string, User>();

let userCounter = 0;

const defaultJwtService = new JwtService({
  secret: TEST_JWT_SECRET,
  signOptions: { expiresIn: 3600 },
});

/**
 * Reusable test helper:
 * Creates a user with the requested role, persists it in the test store,
 * and returns the user alongside a signed JWT and ready-to-use Authorization header.
 */
export async function createTestUser(
  role: UserRole = UserRole.SE,
  options: CreateTestUserOptions = {},
): Promise<TestUserContext> {
  userCounter += 1;

  const plainPassword = options.password ?? 'TestPassword123!';
  const email = (
    options.email ?? `test-${role.toLowerCase()}-${userCounter}@nirmaniq.com`
  )
    .trim()
    .toLowerCase();
  const name = options.name ?? `Test ${role} User ${userCounter}`;
  const passwordHash = await bcrypt.hash(plainPassword, 4);

  const user: User = {
    id: randomUUID(),
    name,
    email,
    passwordHash,
    role,
    createdAt: new Date(),
  };

  testUserStore.set(user.id, user);

  const signer = options.jwtService ?? defaultJwtService;
  const token = await signer.signAsync(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      type: 'access',
    },
    { expiresIn: options.expiresIn ?? 3600 },
  );

  return {
    user,
    token,
    authHeader: `Bearer ${token}`,
    plainPassword,
  };
}

export function clearTestUsers(): void {
  testUserStore.clear();
  userCounter = 0;
}

/**
 * In-memory TypeORM-compatible User repository backed by testUserStore.
 * Lets services like AuthService read users created by createTestUser().
 */
export const inMemoryTestUserRepo = {
  findOne: async ({ where }: { where: Partial<User> }) => {
    for (const user of testUserStore.values()) {
      const matches = Object.entries(where).every(
        ([key, val]) => user[key as keyof User] === val,
      );
      if (matches) return { ...user };
    }
    return null;
  },
  create: (partial: Partial<User>): User => ({
    id: randomUUID(),
    name: partial.name ?? '',
    email: partial.email ?? '',
    passwordHash: partial.passwordHash ?? '',
    role: partial.role ?? UserRole.SE,
    createdAt: new Date(),
  }),
  save: async (user: User): Promise<User> => {
    const saved: User = { ...user, id: user.id || randomUUID() };
    testUserStore.set(saved.id, saved);
    return { ...saved };
  },
};