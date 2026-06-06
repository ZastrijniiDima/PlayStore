import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ChatService } from './chat.service';

type AuthRequest = Request & { user: { id: string } };

@ApiTags('chat')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('conversations')
  list(@Req() req: AuthRequest) {
    return this.chatService.list(req.user.id);
  }

  @Post('direct')
  direct(@Req() req: AuthRequest, @Body('userId') userId: string) {
    return this.chatService.findOrCreateDirect(req.user.id, userId);
  }

  @Get('conversations/:id/messages')
  messages(@Req() req: AuthRequest, @Param('id') id: string) {
    return this.chatService.messages(req.user.id, id);
  }

  @Post('conversations/:id/messages')
  send(@Req() req: AuthRequest, @Param('id') id: string, @Body('body') body: string) {
    return this.chatService.send(req.user.id, id, body || '');
  }

  @Post('conversations/:id/read')
  markRead(@Req() req: AuthRequest, @Param('id') id: string) {
    return this.chatService.markRead(req.user.id, id);
  }
}
