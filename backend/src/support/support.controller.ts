import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { SupportService } from './support.service';

type AuthRequest = Request & { user: { id: string } };

@ApiTags('support')
@Controller('support')
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  mine(@Req() req: AuthRequest) {
    return this.supportService.getMine(req.user.id);
  }

  @Post('messages')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  send(@Req() req: AuthRequest, @Body('body') body: string) {
    return this.supportService.sendFromUser(req.user.id, body || '');
  }

  @Get('tickets')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth()
  listAll() {
    return this.supportService.listAll();
  }

  @Post('tickets/:id/messages')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth()
  adminSend(@Param('id') id: string, @Body('body') body: string) {
    return this.supportService.sendFromAdmin(id, body || '');
  }

  @Post('telegram/webhook')
  telegramWebhook(@Body() update: any) {
    return this.supportService.receiveTelegramUpdate(update);
  }
}
