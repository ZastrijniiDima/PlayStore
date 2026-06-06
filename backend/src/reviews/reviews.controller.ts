import { Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ReviewsService } from './reviews.service';

type AuthRequest = Request & { user: { id: string } };

@ApiTags('reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get('game/:gameId')
  findForGame(@Param('gameId') gameId: string) {
    return this.reviewsService.findForGame(gameId);
  }

  @Post('game/:gameId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  create(
    @Req() req: AuthRequest,
    @Param('gameId') gameId: string,
    @Body('rating') rating: number,
    @Body('text') text: string,
  ) {
    return this.reviewsService.upsert(req.user.id, gameId, Number(rating), text);
  }

  @Delete('game/:gameId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  remove(@Req() req: AuthRequest, @Param('gameId') gameId: string) {
    return this.reviewsService.remove(req.user.id, gameId);
  }
}
