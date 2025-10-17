import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class TmdbService {
  private readonly TMDB_BASE_URL = 'https://api.themoviedb.org/3';
  private readonly API_KEY: string;
  private readonly logger = new Logger(TmdbService.name);
    
  // Déclaration de la Map
  private genreMap: Map<number, string> = new Map();


  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    
  ) {
    const apiKey = this.configService.get<string>('TMDB_API_KEY');    
    // Vérification de la clé API pour TypeScript et pour la robustesse
    if (!apiKey) {
      throw new InternalServerErrorException('TMDB_API_KEY is not configured in environment variables.');
    }
    this.API_KEY = apiKey;
    this.fetchAndCacheGenres();
  }





  /**
   * Récupère un média aléatoire (film ou série) de la liste "discover".
   */
  async getDiscoverMedia(): Promise<any> {
    const randomPage = Math.floor(Math.random() * 500) + 1;
    const url = `${this.TMDB_BASE_URL}/discover/movie`;
    
    try {
      const response = await firstValueFrom(
        this.httpService.get(url, {
          params: {
            api_key: this.API_KEY,
            language: 'fr-FR',
            sort_by: 'popularity.desc',
            page: randomPage,
            'vote_count.gte': 100,
          },
        }),
      );

      const results = response.data.results;
      if (!results || results.length === 0) {
        throw new InternalServerErrorException('TMDB did not return any results.');
      }
      
      const randomIndex = Math.floor(Math.random() * results.length);
      return results[randomIndex];

    } catch (error) {
      console.error('TMDB API Error:', error.message);
      throw new InternalServerErrorException('Failed to fetch media from TMDB.');
    }
  }


    //Récupère la liste complète des genres et la met en cache
  private async fetchAndCacheGenres(): Promise<void> {
    const url = `${this.TMDB_BASE_URL}/genre/movie/list`;
    try {
      const response = await firstValueFrom(
        this.httpService.get(url, {
          params: {
            api_key: this.API_KEY,
            language: 'fr-FR',
          },
        }),
      );
      
      // Mettre en cache les genres (ID -> Nom)
      response.data.genres.forEach(genre => {
        this.genreMap.set(genre.id, genre.name);
      });
      this.logger.log(`TMDB: ${this.genreMap.size} genres chargés et mis en cache.`);

    } catch (error) {
      this.logger.error('Erreur lors de la récupération de la liste des genres TMDB', error.message);
    }
  }

  // MÉTHODE pour que le MoviesService puisse l'utiliser
  public mapGenreIdsToNames(ids: number[]): string[] {
      if (!this.genreMap.size || !ids) {
          return [];
      }
      // Mappe les ID vers les noms en utilisant la carte mise en cache
      return ids
          .map(id => this.genreMap.get(id))
          .filter(name => name !== undefined) as string[]; // Filtre les IDs inconnus
  }

}