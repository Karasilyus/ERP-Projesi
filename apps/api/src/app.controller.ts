import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';
import { DatabaseHealthService } from './database-health.service.js';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly databaseHealthService: DatabaseHealthService,
  ) {}

  @Get('/health')
  getHealth(): { status: 'ok' } {
    return this.appService.getHealth();
  }

  @Get('/health/ready')
  getReadiness(): Promise<{ status: 'ok'; database: 'connected' }> {
    return this.databaseHealthService.check();
  }
}
