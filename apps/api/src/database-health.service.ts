import {
  Injectable,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class DatabaseHealthService implements OnModuleDestroy {
  private readonly prisma = new PrismaClient();

  async check(): Promise<{ status: 'ok'; database: 'connected' }> {
    if (!process.env.DATABASE_URL) {
      throw new ServiceUnavailableException('DATABASE_URL yapılandırılmamış.');
    }

    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', database: 'connected' };
    } catch {
      throw new ServiceUnavailableException(
        'Veritabanı bağlantısı kurulamadı.',
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.prisma.$disconnect();
  }
}
