import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Movie, MovieDocument } from './schemas/movies.schema';
import { TmdbService } from '../../tmdb/tmdb.service'; 


@Injectable()
export class MoviesService {
  private readonly logger = new Logger(MoviesService.name);


  constructor(
    @InjectModel(Movie.name) private movieModel: Model<MovieDocument>,
    private readonly tmdbService: TmdbService, 
  ) {}


    /**
   * Récupère un film/série en cache par son ID TMDB.
   */
  async findByTmdbId(tmdbId: number): Promise<MovieDocument> {
      const movie = await this.movieModel.findOne({ tmdbId }).exec();

      if (!movie) {
        throw new NotFoundException(`Movie with TMDB ID ${tmdbId} not found in cache.`);
      }
      
      return movie;
  }

  /**
   * Cache le média dans la DB locale et le retourne.
   */
  async cacheMedia(tmdbData: any): Promise<MovieDocument> { 
    // 1. Recherche si le film existe déjà (vérification omise pour la concision)
    const existingMovie = await this.movieModel.findOne({ tmdbId: tmdbData.id }).exec();
    if (existingMovie) {
      console.log("Existing movie: ", existingMovie)
      return existingMovie; // Retourne le document existant
    }

    // 2. Création et sauvegarde
    const createdMovie = new this.movieModel({
        tmdbId: tmdbData.id,
        title: tmdbData.title || tmdbData.name,
        overView: tmdbData.overview,
        genres: this.tmdbService.mapGenreIdsToNames(tmdbData.genre_ids),
        posterPath: tmdbData.poster_path,
    });

    return createdMovie.save(); 
  }
}