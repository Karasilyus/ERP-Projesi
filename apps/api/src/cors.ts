import type { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface.js';

export function createCorsOptions(
  origins: string | undefined,
  nodeEnv: string | undefined,
): CorsOptions {
  const allowedOrigins =
    origins === undefined
      ? nodeEnv === 'production'
        ? []
        : ['http://localhost:3000']
      : origins.split(',').map((origin) => origin.trim());

  for (const origin of allowedOrigins) {
    let url: URL;
    try {
      url = new URL(origin);
    } catch {
      throw new Error(
        'CORS_ALLOWED_ORIGINS geçerli origin adresleri içermelidir.',
      );
    }

    if (
      !['http:', 'https:'].includes(url.protocol) ||
      origin.includes('*') ||
      url.origin !== origin ||
      url.username ||
      url.password
    ) {
      throw new Error(
        'CORS_ALLOWED_ORIGINS geçerli origin adresleri içermelidir.',
      );
    }
  }

  return { origin: allowedOrigins, credentials: true };
}
