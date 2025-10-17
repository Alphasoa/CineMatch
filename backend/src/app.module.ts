import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { MoviesModule } from './movies/movies.module';
import { SessionsModule } from './sessions/sessions.module';
import { SwipesModule } from './swipes/swipes.module';
import { TmdbModule } from '../tmdb/tmdb.module';

@Module({
  imports: [
    
    // 1. Charge les variables .env globalement
    ConfigModule.forRoot({
      isGlobal: true, 
      envFilePath: '.env',
    }),
    
    // 2. Configure la connexion MongoDB de manière asynchrone
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.get<string>('MONGO_URI'), 
      }),
      inject: [ConfigService],
    }),
    
    MoviesModule,
    SessionsModule,
    SwipesModule,
    TmdbModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}