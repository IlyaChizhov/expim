import { ArgumentsHost, Catch, ExceptionFilter, Logger } from '@nestjs/common';
import type { Response } from 'express';
import type { ApiError } from '../../../shared/contract';
import { ApiException } from './api.exception';

const MESSAGES: Record<number, string> = {
  400: 'Некорректный запрос',
  404: 'Адрес не найден',
  413: 'Слишком большой запрос',
};

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(error: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    if (error instanceof ApiException) {
      response.status(error.getStatus()).json(error.body);
      return;
    }

    const status = httpStatus(error);
    if (status >= 500) this.logger.error(error instanceof Error ? error.stack : error);
    const body: ApiError = {
      message: MESSAGES[status] ?? (status >= 500 ? 'Внутренняя ошибка сервера' : MESSAGES[400]),
    };
    response.status(status).json(body);
  }
}

/** Код есть и у исключений Nest, и у ошибок middleware Express (например, body-parser). */
function httpStatus(error: unknown): number {
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === 'number' && status >= 400 && status < 600 ? status : 500;
}
