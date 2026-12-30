import { ForbiddenException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { isUUID } from 'class-validator';
import type { PrismaService } from './prisma.service.js';

export const TENANT_SETTING = 'app.current_tenant';
export const USER_SETTING = 'app.current_user';

type Work<T> = (transaction: Prisma.TransactionClient) => Promise<T>;

// is_local = true: the value is discarded when the transaction ends.
async function setLocal(
  transaction: Prisma.TransactionClient,
  setting: string,
  value: string,
): Promise<void> {
  await transaction.$executeRaw`SELECT set_config(${setting}, ${value}, true)`;
}

export class TenantDatabase {
  // Must be the unguarded client; see DatabaseModule.
  constructor(private readonly client: PrismaService) {}

  /** Read-only view of the authenticated user's own companies and memberships. */
  async runAsUser<T>(userId: string, work: Work<T>): Promise<T> {
    if (!isUUID(userId)) {
      throw new ForbiddenException('Firma üyeliği etkin değil.');
    }
    return this.client.$transaction(async (transaction) => {
      await setLocal(transaction, USER_SETTING, userId);
      return work(transaction);
    });
  }

  /** Only for creating a company: the caller must generate `companyId` itself. */
  async runForNewTenant<T>(companyId: string, work: Work<T>): Promise<T> {
    return this.client.$transaction(async (transaction) => {
      await setLocal(transaction, TENANT_SETTING, companyId);
      return work(transaction);
    });
  }

  async run<T>(
    { userId, companyId }: { userId: string; companyId: string },
    work: Work<T>,
  ): Promise<T> {
    if (!isUUID(companyId)) {
      throw new ForbiddenException('Firma üyeliği etkin değil.');
    }

    return this.runAsUser(userId, async (transaction) => {
      const membership = await transaction.membership.findFirst({
        where: {
          userId,
          companyId,
          status: 'ACTIVE',
          company: { status: 'ACTIVE' },
        },
        select: { id: true },
      });
      if (!membership) {
        throw new ForbiddenException('Firma üyeliği etkin değil.');
      }

      await setLocal(transaction, TENANT_SETTING, companyId);
      // Otherwise the user's other companies would stay readable in this tenant.
      await setLocal(transaction, USER_SETTING, '');
      return work(transaction);
    });
  }
}
