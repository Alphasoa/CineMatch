import { Controller, Get, Param, NotFoundException } from '@nestjs/common';
import { MoviesService } from './movies.service';

@Controller('movies') 
export class MoviesController {
  constructor(private readonly moviesService: MoviesService) {}

  @Get('health')
  getHealth(): { status: string } {
    return { status: 'Movies module is healthy' };
  }

  @Get(':tmdbId')
  async findOne(@Param('tmdbId') tmdbId: string): Promise<any> {
    const id = parseInt(tmdbId, 10);
    if (isNaN(id)) {
        throw new NotFoundException('Invalid TMDB ID format.');
    }
    const movie = await this.moviesService.findByTmdbId(id);

    if (!movie) {
      throw new NotFoundException(`Movie with TMDB ID ${id} not found in cache.`);
    }

    return movie; 
  }
}