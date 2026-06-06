import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CartService } from './cart.service';

type AuthRequest = Request & { user: { id: string } };

@ApiTags('cart')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  findMine(@Req() req: AuthRequest) {
    return this.cartService.findForUser(req.user.id);
  }

  @Post()
  add(@Req() req: AuthRequest, @Body('gameId') gameId: string, @Body('quantity') quantity?: number) {
    return this.cartService.add(req.user.id, gameId, Number(quantity || 1));
  }

  @Patch(':gameId')
  update(@Req() req: AuthRequest, @Param('gameId') gameId: string, @Body('quantity') quantity: number) {
    return this.cartService.updateQuantity(req.user.id, gameId, Number(quantity));
  }

  @Delete(':gameId')
  remove(@Req() req: AuthRequest, @Param('gameId') gameId: string) {
    return this.cartService.remove(req.user.id, gameId);
  }
}
