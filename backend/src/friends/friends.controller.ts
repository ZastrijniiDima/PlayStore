import { Body, Controller, Delete, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FriendsService } from './friends.service';

type AuthRequest = Request & { user: { id: string } };

@ApiTags('friends')
@Controller()
export class FriendsController {
  constructor(private readonly friendsService: FriendsService) {}

  @Get('users/search')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  search(@Req() req: AuthRequest, @Query('q') query = '') {
    return this.friendsService.search(req.user.id, query);
  }

  @Get('users/:id')
  async publicProfile(@Req() req: Request & { user?: { id: string } }, @Param('id') id: string) {
    return this.friendsService.publicProfile(req.user?.id, id);
  }

  @Get('friends')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  list(@Req() req: AuthRequest) {
    return this.friendsService.list(req.user.id);
  }

  @Get('friends/pending')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  pending(@Req() req: AuthRequest) {
    return this.friendsService.pending(req.user.id);
  }

  @Post('friends/request')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  request(@Req() req: AuthRequest, @Body('userId') userId: string) {
    return this.friendsService.request(req.user.id, userId);
  }

  @Post('friends/:id/accept')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  accept(@Req() req: AuthRequest, @Param('id') id: string) {
    return this.friendsService.accept(req.user.id, id);
  }

  @Delete('friends/:id/reject')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  reject(@Req() req: AuthRequest, @Param('id') id: string) {
    return this.friendsService.reject(req.user.id, id);
  }

  @Delete('friends/:userId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  remove(@Req() req: AuthRequest, @Param('userId') userId: string) {
    return this.friendsService.remove(req.user.id, userId);
  }
}
