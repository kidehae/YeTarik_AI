import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
// Add these two lines at the very top of src/main.ts
import { setDefaultResultOrder } from 'node:dns';
setDefaultResultOrder('ipv4first');

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
