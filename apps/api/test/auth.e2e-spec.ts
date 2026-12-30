import {
  Controller,
  ExecutionContext,
  createParamDecorator,
  Get,
  INestApplication,
  ValidationPipe,
  UseGuards,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AuthController } from '../src/auth/auth.controller.js';
import {
  CurrentUser,
  RequirePermissions,
} from '../src/auth/auth.decorators.js';
import {
  AccessTokenGuard,
  PermissionGuard,
  TenantGuard,
} from '../src/auth/auth.guards.js';
import type { AuthRequest } from '../src/auth/auth-request.js';
import { AuthService, type AuthUser } from '../src/auth/auth.service.js';
import { PasswordService } from '../src/auth/password.service.js';
import { TokenService } from '../src/auth/token.service.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { TenantDatabase } from '../src/database/tenant-database.js';

const companyId = '8aa78206-60f5-4e8e-a683-e18bad818e3d';
const otherCompanyId = 'ce0f6438-ad24-4cae-9ad9-5009473c3a78';
const RequestContext = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthRequest>(),
);

@Controller('test')
class GuardTestController {
  @Get('protected')
  @UseGuards(AccessTokenGuard, TenantGuard, PermissionGuard)
  @RequirePermissions('crm.customers.read')
  getProtected(
    @CurrentUser() user: AuthUser,
    @RequestContext() requestContext: AuthRequest,
  ) {
    return {
      userId: user.id,
      companyId: requestContext.tenant?.companyId,
    };
  }
}

describe('Authentication and authorization (e2e)', () => {
  let app: INestApplication<App>;
  let userRecords: Array<{
    id: string;
    status: string;
    email: string;
    fullName: string;
    passwordHash: string;
  }>;
  let sessions: Array<Record<string, unknown>>;
  let membershipActive = true;
  let membershipPermissions = ['crm.customers.read'];

  const prisma = {
    $executeRaw: vi.fn(async () => 1),
    $transaction: vi.fn(
      async (work: (client: unknown) => Promise<unknown>): Promise<unknown> =>
        work(prisma),
    ),
    user: {
      create: vi.fn(
        async ({
          data,
        }: {
          data: { email: string; fullName: string; passwordHash: string };
        }) => {
          if (userRecords.some((user) => user.email === data.email)) {
            throw new Prisma.PrismaClientKnownRequestError(
              'unique constraint',
              { code: 'P2002', clientVersion: 'test' },
            );
          }
          const user = {
            id: '5dfdbed1-0e22-4ff8-9d96-32aa58bd048e',
            status: 'ACTIVE',
            ...data,
          };
          userRecords.push(user);
          return {
            id: user.id,
            email: user.email,
            fullName: user.fullName,
          };
        },
      ),
      findUnique: vi.fn(
        async ({ where }: { where: { email: string } }) =>
          userRecords.find((user) => user.email === where.email) ?? null,
      ),
    },
    authSession: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const session = { revokedAt: null, ...data };
        sessions.push(session);
        return session;
      }),
      findUnique: vi.fn(
        async ({ where }: { where: { id: string } }) =>
          sessions.find((session) => session.id === where.id) ?? null,
      ),
      findFirst: vi.fn(
        async ({
          where,
        }: {
          where: { id: string; userId: string; expiresAt: { gt: Date } };
        }) => {
          const session = sessions.find(
            (candidate) =>
              candidate.id === where.id &&
              candidate.userId === where.userId &&
              candidate.revokedAt === null &&
              (candidate.expiresAt as Date) > where.expiresAt.gt,
          );
          if (!session) return null;
          const user = userRecords.find(
            (record) => record.id === session.userId,
          );
          if (!user) return null;
          return {
            id: session.id,
            user: {
              id: user.id,
              email: user.email,
              fullName: user.fullName,
              status: user.status,
            },
          };
        },
      ),
      updateMany: vi.fn(
        async ({
          where,
          data,
        }: {
          where: Record<string, unknown>;
          data: Record<string, unknown>;
        }) => {
          const session = sessions.find((candidate) =>
            Object.entries(where).every(([key, value]) => {
              if (key === 'expiresAt') {
                return (
                  (candidate.expiresAt as Date) > (value as { gt: Date }).gt
                );
              }
              return candidate[key] === value;
            }),
          );
          if (!session) return { count: 0 };
          Object.assign(session, data);
          return { count: 1 };
        },
      ),
    },
    membership: {
      findFirst: vi.fn(async ({ where }: { where: { companyId: string } }) => {
        if (!membershipActive || where.companyId !== companyId) return null;
        return {
          roleId: 'owner-role',
          role: {
            permissions: membershipPermissions.map((code) => ({
              permission: { code },
            })),
          },
        };
      }),
    },
  };

  beforeEach(async () => {
    userRecords = [];
    sessions = [];
    membershipActive = true;
    membershipPermissions = ['crm.customers.read'];
    const module = await Test.createTestingModule({
      imports: [
        JwtModule.register({}),
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({
              AUTH_ACCESS_TOKEN_SECRET:
                'test-only-access-secret-with-at-least-32-characters',
              AUTH_REFRESH_TOKEN_SECRET:
                'test-only-refresh-secret-with-at-least-32-characters',
              AUTH_ACCESS_TOKEN_TTL_SECONDS: 900,
              AUTH_REFRESH_TOKEN_TTL_SECONDS: 3600,
            }),
          ],
        }),
      ],
      controllers: [AuthController, GuardTestController],
      providers: [
        AuthService,
        PasswordService,
        TokenService,
        AccessTokenGuard,
        TenantGuard,
        PermissionGuard,
        { provide: PrismaService, useValue: prisma },
        {
          provide: TenantDatabase,
          useValue: new TenantDatabase(prisma as unknown as PrismaService),
        },
      ],
    }).compile();

    app = module.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    if (app) await app.close();
  });

  function setCookies(header: unknown): string[] {
    if (Array.isArray(header))
      return header.filter((value) => typeof value === 'string');
    return typeof header === 'string' ? [header] : [];
  }

  it('registers with normalized email and rejects duplicate email case-insensitively', async () => {
    const payload = {
      fullName: 'Ada Lovelace',
      email: 'ADA@example.com',
      password: 'a-long-test-password',
    };
    const registered = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send(payload)
      .expect(201);
    expect(registered.body.email).toBe('ada@example.com');
    expect(registered.body).not.toHaveProperty('passwordHash');
    expect(userRecords[0].passwordHash).not.toBe(payload.password);

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ ...payload, email: 'ada@EXAMPLE.com' })
      .expect(409);
  });

  it('validates login DTOs and rejects invalid credentials', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'long-password-1',
      })
      .expect(201);
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'ada@example.com', password: 'wrong-password' })
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'not-an-email', password: '' })
      .expect(400);
  });

  it('sets HttpOnly auth cookies, rotates refresh tokens, and revokes sessions on logout', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'long-password-1',
      })
      .expect(201);

    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'ada@example.com', password: 'long-password-1' })
      .expect(200);
    expect(login.body).not.toHaveProperty('passwordHash');
    const cookies = setCookies(login.headers['set-cookie']);
    expect(cookies).toHaveLength(2);
    expect(cookies.every((cookie) => /httponly/i.test(cookie))).toBe(true);
    expect(
      cookies.some((cookie) => cookie.startsWith('erp_access_token=')),
    ).toBe(true);
    const accessCookie = cookies.find((cookie) =>
      cookie.startsWith('erp_access_token='),
    )!;
    const refreshCookie = cookies.find((cookie) =>
      cookie.startsWith('erp_refresh_token='),
    )!;
    const oldRefresh = refreshCookie.split(';', 1)[0];
    expect(sessions[0].refreshTokenHash).not.toBe(oldRefresh.split('=', 2)[1]);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Cookie', accessCookie)
      .expect(200);

    const refreshed = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', oldRefresh)
      .expect(200);
    const rotatedCookies = setCookies(refreshed.headers['set-cookie']);
    const newRefresh = rotatedCookies.find((cookie) =>
      cookie.startsWith('erp_refresh_token='),
    )!;
    expect(newRefresh).not.toBe(refreshCookie);

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', oldRefresh)
      .expect(401);

    const secondLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'ada@example.com', password: 'long-password-1' })
      .expect(200);
    const secondCookies = setCookies(secondLogin.headers['set-cookie']);
    const logoutRefresh = secondCookies.find((cookie) =>
      cookie.startsWith('erp_refresh_token='),
    )!;
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Cookie', logoutRefresh.split(';', 1)[0])
      .expect(204);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set(
        'Cookie',
        secondCookies
          .find((cookie) => cookie.startsWith('erp_access_token='))!
          .split(';', 1)[0],
      )
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', logoutRefresh.split(';', 1)[0])
      .expect(401);
  });

  it('rejects unauthenticated, non-member, and unauthorized tenant requests', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/test/protected')
      .set('X-Company-ID', companyId)
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'long-password-1',
      })
      .expect(201);
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'ada@example.com', password: 'long-password-1' })
      .expect(200);
    const accessCookie = setCookies(login.headers['set-cookie'])
      .find((cookie) => cookie.startsWith('erp_access_token='))!
      .split(';', 1)[0];

    const allowed = await request(app.getHttpServer())
      .get('/api/v1/test/protected')
      .set('Cookie', accessCookie)
      .set('X-Company-ID', companyId)
      .expect(200);
    expect(allowed.body.companyId).toBe(companyId);

    await request(app.getHttpServer())
      .get('/api/v1/test/protected')
      .set('Cookie', accessCookie)
      .set('X-Company-ID', otherCompanyId)
      .expect(403);

    membershipActive = false;
    await request(app.getHttpServer())
      .get('/api/v1/test/protected')
      .set('Cookie', accessCookie)
      .set('X-Company-ID', companyId)
      .expect(403);

    membershipActive = true;
    membershipPermissions = [];
    await request(app.getHttpServer())
      .get('/api/v1/test/protected')
      .set('Cookie', accessCookie)
      .set('X-Company-ID', companyId)
      .expect(403);
  });
});
