// import { NestFactory } from '@nestjs/core';
// import { AppModule } from './app.module';
// import { setDefaultResultOrder } from 'node:dns';
// setDefaultResultOrder('ipv4first');

// async function bootstrap() {
//   const app = await NestFactory.create(AppModule);
//   await app.listen(process.env.PORT ?? 3000);
// }
// bootstrap();


import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable CORS so your frontend can connect
  app.enableCors({
    origin: '*', // Or specify your frontend domain once deployed
    credentials: true,
  });

  const port = process.env.PORT || 3000;
  await app.listen(port, '0.0.0.0');
  console.log(`Application is running on port: ${port}`);
}
bootstrap();