import {
  INestApplication,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AccessTokenGuard } from '../src/auth/auth.guards.js';
import { TokenService } from '../src/auth/token.service.js';
import { CompaniesController } from '../src/companies/companies.controller.js';
import { CompaniesService } from '../src/companies/companies.service.js';
import { slugify } from '../src/companies/slug.js';
import type { PrismaService } from '../src/database/prisma.service.js';
import { TenantDatabase } from '../src/database/tenant-database.js';

const userA = '5dfdbed1-0e22-4ff8-9d96-32aa58bd048e';
const userB = 'b7a0c3a4-57a1-4a53-9c0e-0a3e2a1d9b10';

interface CompanyRow {
  id: string;
  name: string;
  slug: string;
}
interface RoleRow {
  id: string;
  companyId: string;
  code: string;
  permissionIds: string[];
}
interface MembershipRow {
  userId: string;
  companyId: string;
  roleId: string;
  status: string;
}

describe('Companies (e2e, two tenants)', () => {
  let app: INestApplication<App>;
  let companies: CompanyRow[];
  let roles: RoleRow[];
  let memberships: MembershipRow[];
  let templateExists: boolean;
  let failMembership: boolean;

  const prisma = {
    $executeRaw: vi.fn(async () => 1),
    role: {
      findFirst: vi.fn(async () =>
        templateExists
          ? {
              name: 'Owner',
              permissions: [{ permissionId: 'company.read' }],
            }
          : null,
      ),
      create: vi.fn(
        async ({
          data,
        }: {
          data: {
            companyId: string;
            code: string;
            permissions: { create: Array<{ permissionId: string }> };
          };
        }) => {
          const role = {
            id: `role-${roles.length + 1}`,
            companyId: data.companyId,
            code: data.code,
            permissionIds: data.permissions.create.map(
              ({ permissionId }) => permissionId,
            ),
          };
          roles.push(role);
          return { id: role.id };
        },
      ),
    },
    company: {
      create: vi.fn(async ({ data }: { data: CompanyRow }) => {
        if (companies.some((company) => company.slug === data.slug)) {
          throw new Prisma.PrismaClientKnownRequestError('unique constraint', {
            code: 'P2002',
            clientVersion: 'test',
            meta: { modelName: 'Company', target: null },
          });
        }
        companies.push({ ...data });
        return { ...data };
      }),
      findMany: vi.fn(
        async ({
          where,
        }: {
          where: { memberships: { some: { userId: string } } };
        }) =>
          companies.filter((company) =>
            memberships.some(
              (membership) =>
                membership.companyId === company.id &&
                membership.userId === where.memberships.some.userId &&
                membership.status === 'ACTIVE',
            ),
          ),
      ),
    },
    membership: {
      create: vi.fn(async ({ data }: { data: MembershipRow }) => {
        if (failMembership) throw new Error('membership write failed');
        memberships.push(data);
        return data;
      }),
      findFirst: vi.fn(
        async ({ where }: { where: { userId: string; companyId: string } }) => {
          const membership = memberships.find(
            (row) =>
              row.userId === where.userId &&
              row.companyId === where.companyId &&
              row.status === 'ACTIVE',
          );
          if (!membership) return null;
          return {
            company: companies.find(
              (company) => company.id === membership.companyId,
            ),
          };
        },
      ),
    },
    $transaction: vi.fn(async (work: (client: unknown) => Promise<unknown>) => {
      const snapshot = [
        companies.length,
        roles.length,
        memberships.length,
      ] as const;
      try {
        return await work(prisma);
      } catch (error) {
        [companies.length, roles.length, memberships.length] = snapshot;
        throw error;
      }
    }),
  };

  const tokens = {
    authenticate: async (token: string) => {
      if (token !== userA && token !== userB) throw new UnauthorizedException();
      return {
        sessionId: 'session',
        user: { id: token, email: 'u@example.com', fullName: 'User' },
      };
    },
  };

  const as = (userId: string) => ({ Cookie: `erp_access_token=${userId}` });

  const createCompany = (userId: string, name: string) =>
    request(app.getHttpServer())
      .post('/api/v1/companies')
      .set(as(userId))
      .send({ name });

  beforeEach(async () => {
    companies = [];
    roles = [];
    memberships = [];
    templateExists = true;
    failMembership = false;
    const module = await Test.createTestingModule({
      controllers: [CompaniesController],
      providers: [
        CompaniesService,
        AccessTokenGuard,
        { provide: TokenService, useValue: tokens },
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

  it('creates a company with a company-scoped Owner membership', async () => {
    const created = await createCompany(userA, '  Işık Çelik A.Ş. ').expect(
      201,
    );

    expect(created.body).toEqual({
      id: companies[0].id,
      name: 'Işık Çelik A.Ş.',
      slug: 'isik-celik-a-s',
    });
    expect(roles[0]).toMatchObject({
      companyId: created.body.id,
      code: `owner-${created.body.id}`,
      permissionIds: ['company.read'],
    });
    expect(memberships).toEqual([
      {
        userId: userA,
        companyId: created.body.id,
        roleId: roles[0].id,
        status: 'ACTIVE',
      },
    ]);
  });

  it('keeps slugs and role codes unique for identical names', async () => {
    const first = await createCompany(userA, 'Acme').expect(201);
    const second = await createCompany(userB, 'Acme').expect(201);

    expect(first.body.slug).toBe('acme');
    expect(second.body.slug).toMatch(/^acme-[0-9a-f]{6}$/);
    expect(roles[0].code).not.toBe(roles[1].code);
  });

  it('isolates list and detail between two tenants', async () => {
    const first = await createCompany(userA, 'Tenant A').expect(201);
    const second = await createCompany(userB, 'Tenant B').expect(201);

    const list = await request(app.getHttpServer())
      .get('/api/v1/companies')
      .set(as(userA))
      .expect(200);
    expect(list.body).toEqual([first.body]);

    await request(app.getHttpServer())
      .get(`/api/v1/companies/${first.body.id}`)
      .set(as(userA))
      .expect(200, first.body);
    await request(app.getHttpServer())
      .get(`/api/v1/companies/${second.body.id}`)
      .set(as(userA))
      .set('X-Company-ID', first.body.id)
      .expect(403);

    memberships[0].status = 'SUSPENDED';
    await request(app.getHttpServer())
      .get(`/api/v1/companies/${first.body.id}`)
      .set(as(userA))
      .expect(403);
  });

  it('rolls everything back when the membership cannot be written', async () => {
    failMembership = true;
    await createCompany(userA, 'Acme').expect(500);

    expect([companies, roles, memberships]).toEqual([[], [], []]);
  });

  it('fails without writing when system roles are not seeded', async () => {
    templateExists = false;
    await createCompany(userA, 'Acme').expect(503);

    expect(companies).toEqual([]);
  });

  it('rejects unauthenticated and invalid requests', async () => {
    await request(app.getHttpServer()).get('/api/v1/companies').expect(401);
    await createCompany(userA, ' a ').expect(400);
    await request(app.getHttpServer())
      .post('/api/v1/companies')
      .set(as(userA))
      .send({ name: 'Acme', slug: 'chosen-by-client' })
      .expect(400);
    await request(app.getHttpServer())
      .get('/api/v1/companies/not-a-uuid')
      .set(as(userA))
      .expect(400);
  });

  it('falls back and truncates unusual names into valid slugs', () => {
    expect(slugify('!!!')).toBe('firma');
    expect(slugify(`${'a'.repeat(79)} b`)).toBe('a'.repeat(79));
  });
});
