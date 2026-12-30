import type { PrismaService } from './prisma.service.js';

export class MissingTenantContextError extends Error {
  constructor(model: string) {
    super(`${model} yalnızca TenantDatabase transaction'ı içinde sorgulanır.`);
    this.name = 'MissingTenantContextError';
  }
}

function reject({ model }: { model: string }): Promise<never> {
  return Promise.reject(new MissingTenantContextError(model));
}

// Every new tenant-owned model must be added here. Company, Membership and Role
// are excluded because they are needed to establish the context in the first place.
export function guardTenantModels(client: PrismaService): PrismaService {
  return client.$extends({
    query: {
      companyModule: { $allOperations: reject },
      auditLog: { $allOperations: reject },
    },
  }) as unknown as PrismaService;
}
