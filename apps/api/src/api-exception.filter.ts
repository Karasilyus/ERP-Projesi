import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { randomUUID } from 'node:crypto';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const requestId = randomUUID();
    const statusCode =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;
    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : undefined;
    const responseMessage =
      typeof exceptionResponse === 'object' &&
      exceptionResponse !== null &&
      'message' in exceptionResponse
        ? exceptionResponse.message
        : undefined;
    const validationErrors = Array.isArray(responseMessage)
      ? responseMessage
      : [];
    const message =
      validationErrors.length > 0
        ? 'İstek doğrulamasından geçmedi.'
        : typeof responseMessage === 'string'
          ? responseMessage
          : 'İstek başarısız.';

    if (statusCode === HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error('İşlenmeyen API hatası', { requestId });
    }

    response.setHeader('x-request-id', requestId);
    response.status(statusCode).json({
      statusCode,
      code:
        statusCode === HttpStatus.BAD_REQUEST && validationErrors.length > 0
          ? 'VALIDATION_ERROR'
          : `HTTP_${statusCode}`,
      message,
      errors: validationErrors,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }
}
