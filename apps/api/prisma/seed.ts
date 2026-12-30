import { PrismaClient } from '@prisma/client';
import { PERMISSION_DEFINITIONS } from '../src/auth/permissions.js';

// System roles are only writable by the schema owner, not by the app role.
const prisma = new PrismaClient({
  datasourceUrl: process.env.DATABASE_MIGRATION_URL,
});

const permissions = PERMISSION_DEFINITIONS;

const systemRoles = [
  {
    code: 'system-owner',
    name: 'Owner',
    permissions: permissions.map(([code]) => code),
  },
  {
    code: 'system-admin',
    name: 'Administrator',
    permissions: permissions
      .filter(([code]) => code !== 'company.members.manage')
      .map(([code]) => code),
  },
  {
    code: 'system-member',
    name: 'Member',
    permissions: [
      'company.read',
      'company.members.read',
      'crm.customers.read',
      'inventory.products.read',
      'finance.transactions.read',
      'hr.employees.read',
    ],
  },
] as const;

async function seed(): Promise<void> {
  await prisma.$transaction(async (transaction) => {
    const permissionRecords = new Map<string, string>();

    for (const [code, description] of permissions) {
      const permission = await transaction.permission.upsert({
        where: { code },
        update: { description },
        create: { code, description },
      });
      permissionRecords.set(code, permission.id);
    }

    for (const definition of systemRoles) {
      const role = await transaction.role.upsert({
        where: { code: definition.code },
        update: { name: definition.name, isSystem: true, companyId: null },
        create: {
          code: definition.code,
          name: definition.name,
          isSystem: true,
        },
      });
      await transaction.rolePermission.deleteMany({
        where: { roleId: role.id },
      });

      for (const code of definition.permissions) {
        const permissionId = permissionRecords.get(code);
        if (!permissionId) {
          throw new Error(`Unknown system permission: ${code}`);
        }

        await transaction.rolePermission.create({
          data: { roleId: role.id, permissionId },
        });
      }
    }
  });
}

seed()
  .catch((error: unknown) => {
    console.error('Database seed failed.', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
