import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SwipesController } from './swipes.controller';
import { SwipesService } from './swipes.service';
import { Swipe, SwipeSchema } from './schemas/swipes.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Swipe.name, schema: SwipeSchema }]),
  ],
  controllers: [SwipesController],
  providers: [SwipesService],
  exports: [SwipesService], 
})
export class SwipesModule {}