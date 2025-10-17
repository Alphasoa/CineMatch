// src/main.ts

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common'; 

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Définition du préfixe global
  app.setGlobalPrefix('api'); 

    // Activation du ValidationPipe global
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Supprime les propriétés inconnues dans les DTOs
      forbidNonWhitelisted: true, // Rejette la requête si des champs non-définis sont envoyés
      transform: true, // Transforme les types de données (ex: string -> number pour un @IsInt())
    }),
  );

  app.enableCors({
      origin: true, 
      methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
      credentials: true,
  });

  await app.listen(3000);
}
bootstrap();