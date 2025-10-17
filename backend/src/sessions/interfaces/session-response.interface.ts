import { Session } from '../schemas/session.schema';
import { Movie } from 'src/movies/schemas/movies.schema'; 

// Définition de l'interface pour la réponse de l'API (Session + Media)
export interface SessionResponse extends Session {
    media: Movie;
}