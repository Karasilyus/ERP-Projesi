import { randomBytes, randomUUID } from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { PermissionCode } from '../auth/permissions.js';
import { TenantDatabase } from '../database/tenant-database.js';
import { slugify } from './slug.js';

const OWNER_TEMPLATE_CODE = 'system-owner';
const MAX_SLUG_ATTEMPTS = 5;
const COMPANY_FIELDS = { id: true, name: true, slug: true } as const;

export interface CompanySummary {
  id: string;
  name: string;
  slug: string;
}

// Under RLS PostgreSQL hides the conflicting columns (`target` is null), so match
// the model: slug is the only Company unique key that can realistically collide.
function isSlugConflict(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002' &&
    error.meta?.modelName === 'Company'
  );
}

@Injectable()
export class CompaniesService {
  constructor(private readonly database: TenantDatabase) {}

  async create(userId: string, name: string): Promise<CompanySummary> {
    const base = slugify(name);

    for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt++) {
      const slug =
        attempt === 0 ? base : `${base}-${randomBytes(3).toString('hex')}`;
      try {
        // A unique violation aborts the PostgreSQL transaction, so retry it whole.
        return await this.createWithOwner(userId, name, slug);
      } catch (error) {
        if (!isSlugConflict(error)) throw error;
      }
    }
    throw new ConflictException('Firma için benzersiz adres üretilemedi.');
  }

  list(userId: string): Promise<CompanySummary[]> {
    return this.database.runAsUser(userId, (transaction) =>
      transaction.company.findMany({
        where: {
          status: 'ACTIVE',
          memberships: { some: { userId, status: 'ACTIVE' } },
        },
        select: COMPANY_FIELDS,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
      }),
    );
  }

  async findOne(userId: string, companyId: string): Promise<CompanySummary> {
    const required: PermissionCode = 'company.read';
    const membership = await this.database.runAsUser(userId, (transaction) =>
      transaction.membership.findFirst({
        where: {
          userId,
          companyId,
          status: 'ACTIVE',
          company: { status: 'ACTIVE' },
          role: { permissions: { some: { permission: { code: required } } } },
        },
        select: { company: { select: COMPANY_FIELDS } },
      }),
    );
    // Unknown and foreign companies get the same answer to prevent enumeration.
    if (!membership) {
      throw new ForbiddenException('Bu firmaya erişim yetkiniz yok.');
    }
    return membership.company;
  }

  private createWithOwner(
    userId: string,
    name: string,
    slug: string,
  ): Promise<CompanySummary> {
    const companyId = randomUUID();
    return this.database.runForNewTenant(companyId, async (transaction) => {
      const template = await transaction.role.findFirst({
        where: {
          code: OWNER_TEMPLATE_CODE,
          companyId: null,
          isSystem: true,
        },
        select: {
          name: true,
          permissions: { select: { permissionId: true } },
        },
      });
      if (!template) {
        throw new ServiceUnavailableException(
          'Sistem rolleri hazır değil; veritabanı seed işlemi gerekli.',
        );
      }

      const company = await transaction.company.create({
        data: { id: companyId, name, slug },
        select: COMPANY_FIELDS,
      });
      const role = await transaction.role.create({
        data: {
          companyId,
          code: `owner-${companyId}`,
          name: template.name,
          permissions: {
            create: template.permissions.map(({ permissionId }) => ({
              permissionId,
            })),
          },
        },
        select: { id: true },
      });
      await transaction.membership.create({
        data: { userId, companyId, roleId: role.id, status: 'ACTIVE' },
      });
      return company;
    });
  }
}
