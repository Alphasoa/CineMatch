import { Controller, Get, Post, Body, Param, UsePipes, ValidationPipe, HttpStatus, HttpCode } from '@nestjs/common';
import { SessionsService } from './sessions.service';
import { CreateSwipeDto } from '../swipes/dto/create-swipe.dto';

@Controller('sessions')
// Activation du ValidationPipe pour s'assurer que les DTOs sont valides 
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get('health')
  getHealth(): { status: string } {
    return { status: 'Sessions module is healthy' };
  }

  // POST /api/sessions : Crée une nouvelle session
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create() {
    return this.sessionsService.createSession();
  }

  // GET /api/sessions/CODE : Récupère l'état d'une session
  @Get(':code')
  async findOne(@Param('code') code: string) {
    return this.sessionsService.findByCode(code);
  }

  // POST /api/sessions/CODE/swipe : Enregistre un vote et fait avancer la session
  @Post(':code/swipe')
  async swipe(
    @Param('code') code: string,
    @Body() createSwipeDto: CreateSwipeDto,
  ) {
    return this.sessionsService.handleSwipe(code, createSwipeDto);
  }
}