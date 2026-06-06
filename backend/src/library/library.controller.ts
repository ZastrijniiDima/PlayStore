import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { LibraryService } from './library.service';

type AuthRequest = Request & { user: { id: string } };

@ApiTags('library')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('library')
export class LibraryController {
  constructor(private readonly libraryService: LibraryService) {}

  @Get()
  findMine(@Req() req: AuthRequest, @Query('search') search?: string, @Query('genre') genre?: string) {
    return this.libraryService.findForUser(req.user.id, search, genre);
  }
}
