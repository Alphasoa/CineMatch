import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type SwipeDocument = Swipe & Document;

@Schema({ timestamps: true }) 
export class Swipe {
  // Référence à l'ID interne de la session (clé étrangère virtuelle)
  @Prop({ type: Types.ObjectId, ref: 'Session', required: true })
  session: Types.ObjectId;

  // L'identifiant de l'utilisateur qui a voté
  @Prop({ required: true, index: true })
  userId: string; 

  // L'identifiant TMDB du film/série qui a été voté
  @Prop({ required: true, index: true })
  tmdbId: number;

  // Le vote : 'like' ou 'dislike'
  @Prop({ enum: ['like', 'dislike'], required: true })
  action: string;
}

export const SwipeSchema = SchemaFactory.createForClass(Swipe);

// Empêche qu'un utilisateur vote deux fois pour le même film dans la même session.
SwipeSchema.index({ session: 1, userId: 1, tmdbId: 1 }, { unique: true });