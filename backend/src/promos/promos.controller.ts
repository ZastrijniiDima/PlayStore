import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PromoType, Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { PromosService } from './promos.service';

@ApiTags('promos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('promos')
export class PromosController {
  constructor(private readonly promosService: PromosService) {}

  @Get()
  findAll() {
    return this.promosService.findAll();
  }

  @Post()
  create(
    @Body()
    body: {
      code: string;
      type: PromoType;
      value: number;
      expiresAt: string;
      isActive?: boolean;
      maxUses?: number;
    },
  ) {
    return this.promosService.create(body);
  }
}
