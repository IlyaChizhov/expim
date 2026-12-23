import { HttpException, HttpStatus } from '@nestjs/common';
import type { ApiError } from '../../../shared/contract';

/** Ошибка, текст которой можно показать пользователю как есть. */
export class ApiException extends HttpException {
  constructor(readonly body: ApiError, status: HttpStatus = HttpStatus.BAD_REQUEST) {
    super(body, status);
  }
}
