import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';
import { TenantDatabase } from './tenant-database.js';
import { guardTenantModels } from './tenant-guard.extension.js';

// Not exported: only TenantDatabase may reach tenant-owned models.
const UNGUARDED_CLIENT = Symbol('UNGUARDED_CLIENT');

@Global()
@Module({
  providers: [
    { provide: UNGUARDED_CLIENT, useClass: PrismaService },
    {
      provide: PrismaService,
      useFactory: guardTenantModels,
      inject: [UNGUARDED_CLIENT],
    },
    {
      provide: TenantDatabase,
      useFactory: (client: PrismaService) => new TenantDatabase(client),
      inject: [UNGUARDED_CLIENT],
    },
  ],
  exports: [PrismaService, TenantDatabase],
})
export class DatabaseModule {}
