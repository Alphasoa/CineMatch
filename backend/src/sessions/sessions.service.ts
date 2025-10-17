import { BadRequestException, Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Document } from 'mongoose'; 
import { Session, SessionDocument } from './schemas/session.schema';
import { MoviesService } from '../movies/movies.service';
import { SwipesService } from '../swipes/swipes.service';
import { TmdbService } from '../../tmdb/tmdb.service';
import { CreateSwipeDto } from '../swipes/dto/create-swipe.dto';

import { SessionResponse } from './interfaces/session-response.interface';
import { Movie } from 'src/movies/schemas/movies.schema';
import { MovieDocument } from 'src/movies/schemas/movies.schema';


// Helper pour générer un code de 4 lettres
function generateCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name);

  constructor(
    @InjectModel(Session.name) private sessionModel: Model<SessionDocument>,
    private readonly moviesService: MoviesService,
    private readonly swipesService: SwipesService,
    private readonly tmdbService: TmdbService,
  ) {}


async createSession(): Promise<SessionResponse> {
    let uniqueCode: string;
    let exists = true;
    
    // Assure un code unique
    do {
      uniqueCode = generateCode();
      const existingSession = await this.sessionModel.findOne({ code: uniqueCode });
      exists = !!existingSession;
    } while (exists);

    // 1. Récupère le premier média via TMDB
    const initialTmdbData = await this.tmdbService.getDiscoverMedia();

    console.log("initialTmdbData", initialTmdbData)
    
    // 2. Cache le média localement (CORRECTION DU TYPAGE)
    const initialMovie: MovieDocument = await this.moviesService.cacheMedia(initialTmdbData); 

    console.log("Initial movie", initialMovie)

    // 3. Crée la session
    const createdSession = new this.sessionModel({
      code: uniqueCode,
      currentStep: 1, // La première étape est déjà là
      presentedMedia: [initialMovie.tmdbId], // Ajout du premier film
    });
    
    // 4. SAUVEGARDE de la session
    const session = await createdSession.save();
    this.logger.log(`Session ${session.code} created with first media ${initialMovie.tmdbId}`);
    
    // 5. CONSTRUIRE ET RETOURNER L'OBJET FINAL (Session + Média)
    return {
        ...session.toObject(), 
        media: initialMovie.toObject(), 
    } as SessionResponse;
    
}

  async findByCode(code: string): Promise<SessionDocument> {
      const session = await this.sessionModel.findOne({ code: code.toUpperCase() }).exec();
      
      if (!session) {
        throw new NotFoundException(`Session with code ${code} not found or expired.`);
      }
      return session; 
  }

  /**
   Gère le vote (Swipe), avance l'étape ou donne la recommandation finale.
   */
  async handleSwipe(code: string, createSwipeDto: CreateSwipeDto): Promise<any> {
    // La variable 'session' est maintenant typée SessionDocument
    const session: SessionDocument = await this.findByCode(code); 
    const { userId, tmdbId } = createSwipeDto;
    
    // Vérification 1 : Le film a-t-il été présenté dans cette session ?
    if (!session.presentedMedia.includes(tmdbId)) {
        throw new BadRequestException(`Media ID ${tmdbId} was not presented in this session.`);
    }
    
    // Vérification 2 : L'utilisateur a-t-il déjà voté pour ce film dans cette session ?
    if (await this.swipesService.hasUserSwipedMediaInSession(session.id, userId, tmdbId)) {
        throw new BadRequestException(`User ${userId} already swiped media ${tmdbId} in this session.`);
    }

    // 1. Enregistre le vote (Swipe)
    await this.swipesService.createSwipe({ ...createSwipeDto, sessionId: session.id });
    
    // 2. Si l'étape est < 10, avance à l'étape suivante
    if (session.currentStep < session.requiredSteps) {
      const nextStep = session.currentStep + 1;
      const nextMedia = await this.getNextMedia(session); 
      
      session.currentStep = nextStep;
      session.presentedMedia.push(nextMedia.tmdbId);
      await session.save();
      
      // Retourne le prochain média à présenter au client
      return { step: nextStep, media: nextMedia };
      
    } else {
      // 3. Si l'étape est = 10, détermine la recommandation finale
      return this.getFinalRecommendation(session.id, session.presentedMedia);
    }
  }

  /**
    Tire le prochain média qui n'a pas encore été présenté.
   */
  private async getNextMedia(session: SessionDocument): Promise<any> {
      let nextTmdbData;
      let nextMovie;
      let isNew = false;
      
      while (!isNew) {
          nextTmdbData = await this.tmdbService.getDiscoverMedia();
          if (!session.presentedMedia.includes(nextTmdbData.id)) {
              isNew = true;
          }
      }
      
      // Cache le nouveau média et retourne le document
      nextMovie = await this.moviesService.cacheMedia(nextTmdbData);
      return nextMovie;
  }
  

  /**
   * Calcule le film/série final en fonction des votes 
   */
  private async getFinalRecommendation(sessionId: string, presentedMediaIds: number[]): Promise<any> {
      const allSwipes = await this.swipesService.getVotesForSession(sessionId);
      
      const voteCounts: { 
          [tmdbId: number]: { likes: number, dislikes: number, score: number } 
      } = {};
      
      // 1. Initialisation et comptage
      for (const tmdbId of presentedMediaIds) {
          // Initialisation du compteur pour chaque média présenté
          voteCounts[tmdbId] = { likes: 0, dislikes: 0, score: 0 }; 
      }
      
      for (const swipe of allSwipes) {
          // Vérification si le film est dans l'ensemble des films présentés
          if (voteCounts[swipe.tmdbId]) {
              if (swipe.action === 'like') {
                  voteCounts[swipe.tmdbId].likes++;
              } else {
                  voteCounts[swipe.tmdbId].dislikes++;
              }
          }
      }
      
      // 2. Calculer le score (likes - dislikes)
      let bestMovieId: number | null = null;
      let maxScore = -Infinity;
      
      for (const tmdbId in voteCounts) {
          const score = voteCounts[tmdbId].likes - voteCounts[tmdbId].dislikes;
          voteCounts[tmdbId].score = score;
          
          if (score > maxScore) {
              maxScore = score;
              bestMovieId = parseInt(tmdbId);
          }
      }
      
      if (!bestMovieId) {
          return { message: "No votes recorded or calculation failed." };
      }
      
      const winningMovie = await this.moviesService.findByTmdbId(bestMovieId);
      
      return { 
          message: "Final recommendation determined.", 
          recommendation: winningMovie,
          votesSummary: voteCounts,
      };
  }
  
}