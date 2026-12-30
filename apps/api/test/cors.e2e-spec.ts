import { Controller, Get, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createCorsOptions } from '../src/cors.js';

@Controller('test')
class TestController {
  @Get()
  get() {
    return { ok: true };
  }
}

describe('CORS (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [TestController],
    }).compile();
    app = module.createNestApplication();
    app.enableCors(
      createCorsOptions(
        'http://localhost:3000,https://erp.example.com',
        'production',
      ),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('allows credentialed preflight with the tenant context header', async () => {
    const response = await request(app.getHttpServer())
      .options('/test')
      .set('Origin', 'http://localhost:3000')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type,x-company-id')
      .expect(204);

    expect(response.headers['access-control-allow-origin']).toBe(
      'http://localhost:3000',
    );
    expect(response.headers['access-control-allow-credentials']).toBe('true');
    expect(response.headers['access-control-allow-headers']).toBe(
      'content-type,x-company-id',
    );
  });

  it('allows an explicitly configured origin on a normal request', async () => {
    const response = await request(app.getHttpServer())
      .get('/test')
      .set('Origin', 'https://erp.example.com')
      .expect(200);
    expect(response.headers['access-control-allow-origin']).toBe(
      'https://erp.example.com',
    );
    expect(response.headers['access-control-allow-credentials']).toBe('true');
  });

  it('does not authorize an unlisted origin', async () => {
    const response = await request(app.getHttpServer())
      .options('/test')
      .set('Origin', 'https://evil.example.com')
      .set('Access-Control-Request-Method', 'POST');
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });
});
