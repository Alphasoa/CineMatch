import { IsString, IsNotEmpty, IsIn, IsOptional } from 'class-validator';

export class CreateSessionDto {
  @IsNotEmpty()
  @IsString()
  // L'identifiant de l'utilisateur qui crée la session 
  userId: string; 

  @IsOptional()
  @IsString()
  // Le mode de la session (Film ou Série) 
  @IsIn(['movie', 'tv'])
  mode?: 'movie' | 'tv';
}