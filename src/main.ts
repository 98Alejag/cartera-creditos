import 'dotenv/config';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configurar } from './configurar';

async function iniciar() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configurar(app);
  const puerto = Number(process.env.PORT || 3000);
  await app.listen(puerto);
  console.log(`Aplicación en http://localhost:${puerto}`);
}
iniciar();
