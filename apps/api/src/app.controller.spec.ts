import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DatabaseHealthService } from './database-health.service.js';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        {
          provide: DatabaseHealthService,
          useValue: {
            check: vi
              .fn()
              .mockResolvedValue({ status: 'ok', database: 'connected' }),
          },
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('health', () => {
    it('reports the API as healthy', () => {
      expect(appController.getHealth()).toEqual({ status: 'ok' });
    });

    it('reports database readiness', async () => {
      await expect(appController.getReadiness()).resolves.toEqual({
        status: 'ok',
        database: 'connected',
      });
    });
  });
});
