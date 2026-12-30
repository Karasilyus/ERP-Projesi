import { createCorsOptions } from './cors.js';

describe('createCorsOptions', () => {
  it('uses the documented development origin but no production default', () => {
    expect(createCorsOptions(undefined, 'development')).toEqual({
      origin: ['http://localhost:3000'],
      credentials: true,
    });
    expect(createCorsOptions(undefined, 'production')).toEqual({
      origin: [],
      credentials: true,
    });
  });

  it('accepts explicit comma-separated origins', () => {
    expect(
      createCorsOptions(
        'https://erp.example.com, https://admin.example.com',
        'production',
      ),
    ).toEqual({
      origin: ['https://erp.example.com', 'https://admin.example.com'],
      credentials: true,
    });
  });

  it.each([
    '*',
    '',
    'https://*.example.com',
    'https://erp.example.com/path',
    'null',
  ])('rejects invalid or wildcard origin %s', (origin) => {
    expect(() => createCorsOptions(origin, 'production')).toThrow(
      'CORS_ALLOWED_ORIGINS',
    );
  });
});
