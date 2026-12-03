import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { PrivateDemoGuard } from './private-demo.guard';

async function bootstrap(): Promise<void> {
  const demoGuard = new PrivateDemoGuard(process.env.WINDOPS_DEMO_MODE, process.env.WINDOPS_DEMO_TOKEN);
  const app = await NestFactory.create(AppModule);
  app.useGlobalGuards(demoGuard);
  app.enableShutdownHooks();
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  await app.listen(Number(process.env.PORT ?? 3000), '0.0.0.0');
}

void bootstrap();
