import 'dotenv/config';
import 'reflect-metadata';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import compression from 'compression';
import helmet from 'helmet';
import { join, resolve } from 'path';
import { mkdirSync } from 'fs';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: false,
  });
  const config = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  const prefix = config.get<string>('apiPrefix');
  const uploadDir = resolve(config.get<string>('uploads.dir'));
  mkdirSync(join(uploadDir, 'public'), { recursive: true });
  mkdirSync(join(uploadDir, 'private'), { recursive: true });

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    }),
  );
  app.use(compression());
  const origins = config.get<string[]>('corsOrigins');
  app.enableCors({
    // CORS_ORIGINS=* (o vacío en desarrollo) acepta cualquier origen
    origin: origins.includes('*') || (config.get('env') !== 'production' && !origins.length) ? true : origins,
    credentials: true,
  });

  app.setGlobalPrefix(prefix);
  // Solo los archivos públicos (fotos, 360°, planos, modelos 3D) se sirven estáticamente.
  // Los documentos de verificación y comprobantes viven en /private y requieren rol ADMIN.
  app.useStaticAssets(join(uploadDir, 'public'), {
    prefix: '/uploads/public/',
    maxAge: '7d',
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidUnknownValues: false,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());

  const swagger = new DocumentBuilder()
    .setTitle('InmoMind AI API')
    .setDescription(
      'API REST de la plataforma de gestión inmobiliaria inteligente: inmuebles, IA conversacional, entorno, verificación, pagos QR y administración.',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup(`${prefix}/docs`, app, SwaggerModule.createDocument(app, swagger), {
    swaggerOptions: { persistAuthorization: true },
    customSiteTitle: 'InmoMind AI — API Docs',
  });

  const port = config.get<number>('port');
  await app.listen(port);
  logger.log(`🚀 API lista en http://localhost:${port}/${prefix}`);
  logger.log(`📚 Swagger en http://localhost:${port}/${prefix}/docs`);
}

bootstrap();
