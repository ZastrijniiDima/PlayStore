import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WalletService } from './wallet.service';

type AuthRequest = Request & { user: { id: string } };

@ApiTags('wallet')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get()
  mine(@Req() req: AuthRequest) {
    return this.walletService.getWallet(req.user.id);
  }

  @Post('top-up')
  topUp(@Req() req: AuthRequest, @Body('amount') amount: number) {
    return this.walletService.topUp(req.user.id, Number(amount));
  }

  @Post('redeem')
  redeem(@Req() req: AuthRequest, @Body('code') code: string) {
    return this.walletService.redeemPromo(req.user.id, code || '');
  }
}
