import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    const message = this.getErrorMessage(exception);
    const errorCode = this.getErrorCode(exception, status);

    if (status === HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(message, exception instanceof Error ? exception.stack : undefined);
    } else {
      this.logger.warn(`${status} - ${message}`);
    }

    response.status(status).json({
      success: false,
      message,
      error: errorCode,
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }

  private getErrorMessage(exception: unknown): string {
    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      if (typeof response === 'string') return response;
      if (typeof response === 'object' && response !== null) {
        const resp = response as Record<string, unknown>;
        if (Array.isArray(resp.message)) {
          return resp.message.join(', ');
        }
        if (typeof resp.message === 'string') {
          return resp.message;
        }
        if (resp.error && typeof resp.error === 'string') {
          return resp.error;
        }
      }
    }
    if (exception instanceof Error) return exception.message;
    return 'Internal server error';
  }

  private getErrorCode(exception: unknown, status: number): string {
    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      if (typeof response === 'object' && response !== null) {
        const resp = response as Record<string, unknown>;
        if (resp.error && typeof resp.error === 'string') {
          return resp.error;
        }
      }
      if (status >= 500) return 'INTERNAL_SERVER_ERROR';
      return exception.message.toUpperCase().replace(/ /g, '_');
    }
    return 'INTERNAL_SERVER_ERROR';
  }
}
