import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { writeFileSync } from 'fs';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const config = new DocumentBuilder()
    .setTitle('Sistema Para Denunciar Problemas Urbanos')
    .setDescription('API de denúncias de problemas urbanos')
    .setVersion('1.0')
    .addCookieAuth('session_id')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  writeFileSync('openapi.json', JSON.stringify(document, null, 2));
  console.log('openapi.json gerado com sucesso');
  await app.close();
}

bootstrap();
