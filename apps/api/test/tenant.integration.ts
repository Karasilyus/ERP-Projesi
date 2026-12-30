import {
  Body,
  Controller,
  Get,
  INestApplication,
  Param,
  Patch,
  Req,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AccessTokenGuard, TenantGuard } from '../src/auth/auth.guards.js';
import { AuthModule } from '../src/auth/auth.module.js';
import type { AuthRequest } from '../src/auth/auth-request.js';
import { CompaniesModule } from '../src/companies/companies.module.js';
import { DatabaseModule } from '../src/database/database.module.js';
import { TenantDatabase } from '../src/database/tenant-database.js';

// Test-only resource: the production API has no update endpoint yet.
@Controller('test-modules')
@UseGuards(AccessTokenGuard, TenantGuard)
class TestModuleController {
  constructor(private readonly database: TenantDatabase) {}

  @Get(':id')
  get(@Req() req: AuthRequest, @Param('id') id: string) {
    return this.database.run(
      { userId: req.auth!.user.id, companyId: req.tenant!.companyId },
      (tx) => tx.companyModule.findFirst({ where: { id } }),
    );
  }

  @Patch(':id')
  async update(
    @Req() req: AuthRequest,
    @Param('id') id: string,
    @Body() body: { enabled: boolean },
  ) {
    return this.database.run(
      { userId: req.auth!.user.id, companyId: req.tenant!.companyId },
      (tx) =>
        tx.companyModule.updateMany({
          where: { id },
          data: { enabled: body.enabled },
        }),
    );
  }
}

describe('Tenant isolation (PostgreSQL integration)', () => {
  let app: INestApplication<App>;
  let db: PrismaClient;
  let companyA: string;
  let companyB: string;
  let moduleA: string;
  let moduleB: string;
  let cookieA: string[];
  let cookieB: string[];

  beforeAll(async () => {
    const databaseUrl = process.env.DATABASE_URL;
    const migrationUrl = process.env.DATABASE_MIGRATION_URL;
    const expected = process.env.ERP_TENANT_TEST_DATABASE;
    if (
      !databaseUrl ||
      !migrationUrl ||
      !expected ||
      !/^erp_test_[a-f0-9]{16}$/.test(expected)
    ) {
      throw new Error('Run only via npm run test:tenant:integration');
    }
    const appUrl = new URL(databaseUrl);
    const ownerUrl = new URL(migrationUrl);
    if (
      appUrl.hostname !== '127.0.0.1' ||
      ownerUrl.hostname !== appUrl.hostname ||
      ownerUrl.port !== appUrl.port ||
      appUrl.pathname !== `/${expected}` ||
      ownerUrl.pathname !== appUrl.pathname ||
      appUrl.username !== 'erp_app' ||
      ownerUrl.username !== 'erp_owner'
    ) {
      throw new Error('Unsafe integration database configuration');
    }
    db = new PrismaClient({ datasourceUrl: databaseUrl });
    const identity = await db.$queryRaw<
      Array<{ name: string; superuser: boolean; bypass: boolean }>
    >`
      SELECT current_user AS name, rolsuper AS superuser, rolbypassrls AS bypass
      FROM pg_roles WHERE rolname = current_user`;
    expect(identity).toEqual([
      { name: 'erp_app', superuser: false, bypass: false },
    ]);

    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        DatabaseModule,
        AuthModule,
        CompaniesModule,
      ],
      controllers: [TestModuleController],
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

    const signIn = async (email: string) => {
      const credentials = { email, password: 'Test-password-123' };
      await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ ...credentials, fullName: 'Test User' })
        .expect(201);
      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send(credentials)
        .expect(200);
      const cookies = response.headers['set-cookie'];
      if (!Array.isArray(cookies))
        throw new Error('Login did not return cookies');
      return cookies;
    };
    cookieA = await signIn('a@example.invalid');
    cookieB = await signIn('b@example.invalid');
    const a = await request(app.getHttpServer())
      .post('/api/v1/companies')
      .set('Cookie', cookieA)
      .send({ name: 'Tenant A' })
      .expect(201);
    const b = await request(app.getHttpServer())
      .post('/api/v1/companies')
      .set('Cookie', cookieB)
      .send({ name: 'Tenant B' })
      .expect(201);
    companyA = a.body.id;
    companyB = b.body.id;
    const createModule = (companyId: string) =>
      db.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.current_tenant', ${companyId}, true)`;
        return tx.companyModule.create({
          data: { companyId, moduleCode: 'test' },
        });
      });
    moduleA = (await createModule(companyA)).id;
    moduleB = (await createModule(companyB)).id;
  });

  afterAll(async () => {
    await app?.close();
    await db?.$disconnect();
  });

  it('only exposes own companies over the real API', async () => {
    const list = await request(app.getHttpServer())
      .get('/api/v1/companies')
      .set('Cookie', cookieA)
      .expect(200);
    expect(list.body.map((company: { id: string }) => company.id)).toEqual([
      companyA,
    ]);
    await request(app.getHttpServer())
      .get(`/api/v1/companies/${companyA}`)
      .set('Cookie', cookieA)
      .expect(200);
    await request(app.getHttpServer())
      .get(`/api/v1/companies/${companyB}`)
      .set('Cookie', cookieA)
      .expect(403);
  });

  it('rotates and revokes sessions and enforces unique email and slug', async () => {
    const server = app.getHttpServer();
    const credentials = {
      email: 'c@example.invalid',
      password: 'Test-password-123',
    };
    const registration = { ...credentials, fullName: 'Test User' };
    const cookie = (response: request.Response, name: string) =>
      (response.headers['set-cookie'] as unknown as string[])
        .find((value) => value.startsWith(`${name}=`))!
        .split(';', 1)[0];

    await request(server)
      .post('/api/v1/auth/register')
      .send(registration)
      .expect(201);
    await request(server)
      .post('/api/v1/auth/register')
      .send(registration)
      .expect(409);
    await request(server)
      .post('/api/v1/auth/login')
      .send({ ...credentials, password: 'wrong-password' })
      .expect(401);
    const login = await request(server)
      .post('/api/v1/auth/login')
      .send(credentials)
      .expect(200);

    const first = await request(server)
      .post('/api/v1/companies')
      .set('Cookie', cookie(login, 'erp_access_token'))
      .send({ name: 'Same Name' })
      .expect(201);
    const second = await request(server)
      .post('/api/v1/companies')
      .set('Cookie', cookie(login, 'erp_access_token'))
      .send({ name: 'Same Name' })
      .expect(201);
    expect(second.body.slug).not.toBe(first.body.slug);

    const refreshed = await request(server)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie(login, 'erp_refresh_token'))
      .expect(200);
    await request(server)
      .post('/api/v1/auth/logout')
      .set('Cookie', cookie(refreshed, 'erp_refresh_token'))
      .expect(204);
    await request(server)
      .get('/api/v1/auth/me')
      .set('Cookie', cookie(refreshed, 'erp_access_token'))
      .expect(401);
    await request(server)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie(refreshed, 'erp_refresh_token'))
      .expect(401);
  });

  it('rejects a reused refresh token', async () => {
    const server = app.getHttpServer();
    const login = await request(server)
      .post('/api/v1/auth/login')
      .send({ email: 'c@example.invalid', password: 'Test-password-123' })
      .expect(200);
    const refreshCookie = (login.headers['set-cookie'] as unknown as string[])
      .find((value) => value.startsWith('erp_refresh_token='))!
      .split(';', 1)[0];
    await request(server)
      .post('/api/v1/auth/refresh')
      .set('Cookie', refreshCookie)
      .expect(200);
    await request(server)
      .post('/api/v1/auth/refresh')
      .set('Cookie', refreshCookie)
      .expect(401);
  });

  it('prevents cross-tenant read and write through guarded API', async () => {
    const base = request(app.getHttpServer());
    await base
      .get(`/api/v1/test-modules/${moduleA}`)
      .set('Cookie', cookieA)
      .set('X-Company-ID', companyA)
      .expect(200);
    await base
      .get(`/api/v1/test-modules/${moduleB}`)
      .set('Cookie', cookieA)
      .set('X-Company-ID', companyB)
      .expect(403);
    await base
      .patch(`/api/v1/test-modules/${moduleB}`)
      .set('Cookie', cookieA)
      .set('X-Company-ID', companyB)
      .send({ enabled: false })
      .expect(403);
    const hidden = await base
      .get(`/api/v1/test-modules/${moduleB}`)
      .set('Cookie', cookieA)
      .set('X-Company-ID', companyA)
      .expect(200);
    expect(hidden.body).toEqual({});
    const update = await base
      .patch(`/api/v1/test-modules/${moduleB}`)
      .set('Cookie', cookieA)
      .set('X-Company-ID', companyA)
      .send({ enabled: false })
      .expect(200);
    expect(update.body.count).toBe(0);
    await base
      .patch(`/api/v1/test-modules/${moduleA}`)
      .set('Cookie', cookieA)
      .set('X-Company-ID', companyA)
      .send({ enabled: false })
      .expect(200, { count: 1 });
    const other = await base
      .get(`/api/v1/test-modules/${moduleB}`)
      .set('Cookie', cookieB)
      .set('X-Company-ID', companyB)
      .expect(200);
    expect(other.body.enabled).toBe(true);
  });

  it('enforces RLS for direct application-role SQL', async () => {
    const none = await db.$queryRaw<
      Array<{ count: bigint }>
    >`SELECT count(*) FROM company_modules`;
    expect(none[0].count).toBe(0n);
    await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.current_tenant', ${companyA}, true)`;
      const visible = await tx.$queryRaw<
        Array<{ id: string }>
      >`SELECT id FROM company_modules`;
      expect(visible).toEqual([{ id: moduleA }]);
      const changed =
        await tx.$executeRaw`UPDATE company_modules SET enabled = false WHERE id = ${moduleB}::uuid`;
      expect(changed).toBe(0);
    });
    const afterTransaction = await db.$queryRaw<Array<{ count: bigint }>>`
      SELECT count(*) FROM company_modules`;
    expect(afterTransaction[0].count).toBe(0n);
    await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.current_tenant', ${companyB}, true)`;
      const visible = await tx.$queryRaw<
        Array<{ id: string; enabled: boolean }>
      >`
        SELECT id, enabled FROM company_modules`;
      expect(visible).toEqual([{ id: moduleB, enabled: true }]);
    });
    await expect(
      db.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.current_tenant', ${companyA}, true)`;
        await tx.$executeRaw`INSERT INTO audit_logs (id, company_id, action, entity_type) VALUES (gen_random_uuid(), ${companyB}::uuid, 'test', 'test')`;
      }),
    ).rejects.toThrow(/row.level security/i);
  });
});
