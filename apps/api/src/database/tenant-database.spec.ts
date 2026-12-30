import { ForbiddenException } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';
import { TenantDatabase } from './tenant-database.js';
import {
  guardTenantModels,
  MissingTenantContextError,
} from './tenant-guard.extension.js';

const userId = '5dfdbed1-0e22-4ff8-9d96-32aa58bd048e';
const companyA = '8aa78206-60f5-4e8e-a683-e18bad818e3d';
const companyB = 'ce0f6438-ad24-4cae-9ad9-5009473c3a78';

describe('TenantDatabase', () => {
  let calls: string[];
  let settings: unknown[][];

  const transaction = {
    membership: {
      findFirst: vi.fn(async ({ where }: { where: { companyId: string } }) => {
        calls.push('membership');
        return where.companyId === companyA ? { id: 'membership' } : null;
      }),
    },
    $executeRaw: vi.fn(
      async (sql: TemplateStringsArray, ...values: unknown[]) => {
        calls.push(sql.join('?'));
        settings.push(values);
        return 1;
      },
    ),
  };
  const database = new TenantDatabase({
    $transaction: async (work: (client: unknown) => Promise<unknown>) =>
      work(transaction),
  } as unknown as PrismaService);

  beforeEach(() => {
    calls = [];
    settings = [];
  });

  it('sets a transaction-local tenant after verifying membership', async () => {
    const result = await database.run(
      { userId, companyId: companyA },
      async (client) => {
        calls.push('work');
        expect(client).toBe(transaction);
        return 'done';
      },
    );

    expect(result).toBe('done');
    const setConfig = 'SELECT set_config(?, ?, true)';
    expect(calls).toEqual([
      setConfig,
      'membership',
      setConfig,
      setConfig,
      'work',
    ]);
    expect(settings).toEqual([
      ['app.current_user', userId],
      ['app.current_tenant', companyA],
      ['app.current_user', ''],
    ]);
  });

  it.each([companyB, "x'; RESET ALL; --"])(
    'sets no context and runs no work for %s',
    async (companyId) => {
      const work = vi.fn(async () => undefined);

      await expect(
        database.run({ userId, companyId }, work),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(work).not.toHaveBeenCalled();
      expect(settings.flat()).not.toContain('app.current_tenant');
    },
  );
});

describe('guardTenantModels', () => {
  // The queries are rejected before Prisma opens a connection.
  const client = guardTenantModels(new PrismaService());

  it('rejects tenant-owned queries made outside a tenant transaction', async () => {
    await expect(client.companyModule.findMany()).rejects.toBeInstanceOf(
      MissingTenantContextError,
    );
    await expect(
      client.auditLog.deleteMany({ where: { companyId: companyA } }),
    ).rejects.toBeInstanceOf(MissingTenantContextError);
  });

  it('keeps the shutdown hook on the guarded client', () => {
    expect(typeof client.onModuleDestroy).toBe('function');
  });
});
