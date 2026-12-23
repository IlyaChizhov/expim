import { Logger } from '@nestjs/common';
import { createApp } from './create-app';

async function bootstrap(): Promise<void> {
  const app = await createApp();
  const port = process.env.PORT ?? 3000;
  await app.listen(port, '0.0.0.0');
  new Logger('App').log(`Сервер запущен: http://localhost:${port}`);
}

void bootstrap();
