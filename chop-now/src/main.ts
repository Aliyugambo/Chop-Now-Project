import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { TransformResponseInterceptor } from './common/interceptors/transform-response.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
    rawBody: true,
  });

  const configService = app.get<ConfigService>(ConfigService);
  const apiPrefix = configService.get<string>('app.apiPrefix') ?? 'api/v1';
  const swaggerPath = configService.get<string>('app.swaggerPath') ?? 'api/docs';

  app.setGlobalPrefix(apiPrefix);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    })
  );

  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new LoggingInterceptor(), new TransformResponseInterceptor());

  const corsOrigin = configService.get<string[]>('app.corsOrigin') ?? ['http://localhost:3000'];
  app.enableCors({
    origin: (origin, callback) => {
      const isLocalDevelopmentOrigin =
        !!origin
        && /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin);
      const isConfiguredOrigin = !origin || corsOrigin.includes(origin);

      callback(null, isConfiguredOrigin || isLocalDevelopmentOrigin);
    },
    credentials: true,
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('CHOP-Now API')
    .setDescription('Nigerian multi-vendor food ordering platform backend API')
    .setVersion('1.0.0')
    .addBearerAuth()
    .addServer(`${apiPrefix}`)
    .addTag('Health', 'Application health checks')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);

  SwaggerModule.setup(swaggerPath, app, document);

  const port = configService.get<number>('app.port') ?? 3000;
  await app.listen(port);
  console.log(`Server running on http://localhost:${port}/${apiPrefix}`);
  console.log(`Swagger docs at http://localhost:${port}/${swaggerPath}`);
}

bootstrap();
