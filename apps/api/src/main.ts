import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { ApiExceptionFilter } from './api-exception.filter.js';
import { createCorsOptions } from './cors.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors(
    createCorsOptions(process.env.CORS_ALLOWED_ORIGINS, process.env.NODE_ENV),
  );

  app.setGlobalPrefix('api/v1', {
    exclude: ['/health', '/health/ready'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new ApiExceptionFilter());

  const openApiConfig = new DocumentBuilder()
    .setTitle('AI-Native ERP API')
    .setDescription('ERP platform REST API')
    .setVersion('1.0')
    .build();
  const openApiDocument = SwaggerModule.createDocument(app, openApiConfig);
  SwaggerModule.setup('api/docs', app, openApiDocument);

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
