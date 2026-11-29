import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ZodValidationPipe, patchNestJsSwagger } from 'nestjs-zod';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ErroDto } from './common/dto/erro.dto';

patchNestJsSwagger();

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');

  // Cookies assinados com SESSION_SECRET (usado pelo cookie de sessão).
  app.use(cookieParser(process.env.SESSION_SECRET));

  // Helmet com cabeçalhos seguros (exceto CSP, para não quebrar o Swagger UI).
  app.use(
    helmet({
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: false,
    })
  );

  // CORS explícito: origem, métodos, cabeçalhos e credenciais (cookies).
  app.enableCors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'x-tipo-usuario', 'x-usuario-id'],
  });

  app.useGlobalPipes(new ZodValidationPipe());
  app.useGlobalFilters(new HttpExceptionFilter());

  const config = new DocumentBuilder()
    .setTitle('Sistema Para Denunciar Problemas Urbanos')
    .setDescription('API de denúncias de problemas urbanos')
    .setVersion('1.0')
    .addCookieAuth('session_id')
    .build();
  const documento = SwaggerModule.createDocument(app, config, {
    extraModels: [ErroDto],
  });
  SwaggerModule.setup('api/docs', app, documento);

  await app.listen(process.env.PORT || 3001);
}
bootstrap();
