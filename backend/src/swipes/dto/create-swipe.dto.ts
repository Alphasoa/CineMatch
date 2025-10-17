import { IsNotEmpty, IsEnum, IsNumber, IsMongoId, IsString } from 'class-validator';
export enum SwipeAction {
    LIKE = 'like',
    DISLIKE = 'dislike',
}

export class CreateSwipeDto {
    @IsNotEmpty()
    @IsMongoId()
    sessionId: string; // L'ID interne MongoDB de la session
    

    @IsNotEmpty()
    @IsString()
    userId: string; // L'ID de l'utilisateur qui vote

    @IsNotEmpty()
    @IsNumber()
    tmdbId: number; // L'ID TMDB du média voté

    @IsNotEmpty()
    @IsEnum(SwipeAction)
    action: SwipeAction; // 'like' ou 'dislike'
}