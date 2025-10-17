import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SessionsController } from './sessions.controller';
import { SessionsService } from './sessions.service';
import { Session, SessionSchema } from './schemas/session.schema';
import { MoviesModule } from '../movies/movies.module'; 
import { SwipesModule } from '../swipes/swipes.module';
import { TmdbModule } from '../../tmdb/tmdb.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Session.name, schema: SessionSchema }]),
    MoviesModule, 
    SwipesModule,
    TmdbModule,
  ],
  controllers: [SessionsController],
  providers: [SessionsService],
  exports: [SessionsService], 
})
export class SessionsModule {}