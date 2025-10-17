import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Swipe, SwipeDocument } from './schemas/swipes.schema';
import { CreateSwipeDto } from './dto/create-swipe.dto';

@Injectable()
export class SwipesService {
  constructor(
    @InjectModel(Swipe.name) private swipeModel: Model<SwipeDocument>,
  ) {}

  async createSwipe(createSwipeDto: CreateSwipeDto): Promise<Swipe> {
    const createdSwipe = new this.swipeModel({
        ...createSwipeDto,
        session: new Types.ObjectId(createSwipeDto.sessionId), // Convertir l'ID string en ObjectId
    });
    return createdSwipe.save();
  }

  // Vérifie si un vote existe déjà pour éviter le doublon (utilise l'index unique)
  async hasUserSwipedMediaInSession(sessionId: string, userId: string, tmdbId: number): Promise<boolean> {
      const count = await this.swipeModel.countDocuments({
          session: new Types.ObjectId(sessionId),
          userId,
          tmdbId,
      }).exec();
      return count > 0;
  }
  
  // Récupère tous les votes pour le calcul final
  async getVotesForSession(sessionId: string): Promise<Swipe[]> {
      return this.swipeModel.find({
          session: new Types.ObjectId(sessionId),
      }).exec();
  }
}