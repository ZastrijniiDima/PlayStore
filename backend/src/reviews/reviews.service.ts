import { BadRequestException, Injectable } from '@nestjs/common';
import { AchievementEvent } from '@prisma/client';
import { AchievementsService } from '../achievements/achievements.service';
import { PrismaService } from '../prisma/prisma.service';
import { ProductsService } from '../products/products.service';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly productsService: ProductsService,
    private readonly achievementsService: AchievementsService,
  ) {}

  findForGame(gameId: string) {
    return this.prisma.review.findMany({
      where: { gameId },
      include: { user: { select: { id: true, nickname: true, avatarUrl: true, firstName: true, lastName: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async upsert(userId: string, gameId: string, rating: number, text: string) {
    const libraryItem = await this.prisma.library.findUnique({
      where: { userId_gameId: { userId, gameId } },
    });

    if (!libraryItem) {
      throw new BadRequestException('Doar utilizatorii care au cumpărat jocul pot lăsa recenzii');
    }

    const review = await this.prisma.review.upsert({
      where: { userId_gameId: { userId, gameId } },
      create: { userId, gameId, rating, text },
      update: { rating, text },
      include: { user: { select: { id: true, nickname: true, avatarUrl: true, firstName: true, lastName: true } } },
    });

    await this.productsService.recalculateRating(gameId);
    await this.achievementsService.track(userId, AchievementEvent.FIRST_REVIEW, 1);
    return review;
  }

  async remove(userId: string, gameId: string) {
    const deleted = await this.prisma.review.delete({
      where: { userId_gameId: { userId, gameId } },
    });
    await this.productsService.recalculateRating(gameId);
    return deleted;
  }
}
