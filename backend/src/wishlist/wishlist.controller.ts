import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WishlistService } from './wishlist.service';

type AuthRequest = Request & { user: { id: string } };

@ApiTags('wishlist')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('wishlist')
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @Get()
  findMine(@Req() req: AuthRequest) {
    return this.wishlistService.findForUser(req.user.id);
  }

  @Post()
  add(@Req() req: AuthRequest, @Body('gameId') gameId: string) {
    return this.wishlistService.add(req.user.id, gameId);
  }

  @Delete(':gameId')
  remove(@Req() req: AuthRequest, @Param('gameId') gameId: string) {
    return this.wishlistService.remove(req.user.id, gameId);
  }

  @Patch('reorder')
  reorder(@Req() req: AuthRequest, @Body('gameIds') gameIds: string[]) {
    return this.wishlistService.reorder(req.user.id, gameIds || []);
  }
}
