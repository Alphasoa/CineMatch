import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type SessionDocument = Session & Document;

@Schema({ timestamps: true })
export class Session {
  // Code unique pour rejoindre la partie (ex: 4 lettres)
  @Prop({ required: true, unique: true, index: true, uppercase: true, minlength: 4, maxlength: 4 })
  code: string;

  // L'étape actuelle du jeu (de 0 à 10)
  @Prop({ required: true, default: 0, min: 0, max: 10 })
  currentStep: number;
  
  // Nombre total d'étapes requis (fixé à 10)
  @Prop({ required: true, default: 10 })
  requiredSteps: number;

  // Tableau des identifiants TMDB déjà présentés dans cette session (pour éviter les doublons)
  @Prop([Number])
  presentedMedia: number[];

  // Tableau des IDs utilisateur des participants (pour le multijoueur/bonus)
  @Prop([String])
  participants: string[];

  // Date d'expiration de la session (pour l'index TTL)
  // Durée de vie par défaut (ex: 1 heure d'inactivité)
  @Prop({ default: () => new Date(Date.now() + 3600 * 1000) })
  expiresAt: Date;
}

export const SessionSchema = SchemaFactory.createForClass(Session);

// Index TTL (Time-To-Live) : MongoDB supprime la session après la date 'expiresAt'
SessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });