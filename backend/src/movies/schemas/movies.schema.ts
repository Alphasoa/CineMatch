import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';


@Schema({ timestamps: true })
export class Movie {
  // Identifiant TMDB du film/série, clé unique pour le cache (index critique)
  @Prop({ required: true, unique: true, index: true })
  tmdbId: number;

  @Prop({ required: true })
  title: string;

  // Tableau des noms de genres (ex: ['Action', 'Thriller'])
  @Prop([String])
  genres: string[]; 

  // Année de sortie (ex: "2023")
  @Prop(String)
  year: string;

  @Prop({ type: Number })
  popularity: number;

  // Chemin de l'affiche (path TMDB)
  @Prop({ type: String})
  posterPath: string;

  @Prop({type: String})
  overView: string;

  // Type de média (pour gérer les films ou les séries TMDB)
  @Prop({ enum: ['movie', 'tv'], required: false })
  mediaType?: string;
  
  // Date de mise en cache (gérée par timestamps: true, mais peut être explicite)
  @Prop({ default: Date.now })
  cachedAt: Date;
}
export type MovieDocument = Movie & Document; 
export const MovieSchema = SchemaFactory.createForClass(Movie);