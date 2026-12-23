import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { ApiExceptionFilter } from './common/api-exception.filter';
import { createValidationPipe } from './common/validation';
import { CLIENT_DIST } from './paths';

/** Приложение без запуска сервера: одинаковое для main.ts и тестов. */
export async function createApp(): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: ['error', 'warn'] });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new ApiExceptionFilter());
  // /architecture и /answers это папки со своим index.html: на адрес без слеша
  // express.static отвечает переадресацией на адрес со слешем.
  app.useStaticAssets(CLIENT_DIST);
  app.enableShutdownHooks();
  return app;
}
