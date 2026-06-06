import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WishlistService {
  constructor(private readonly prisma: PrismaService) {}

  findForUser(userId: string) {
    return this.prisma.wishlist.findMany({
      where: { userId },
      include: { game: { include: { category: true, genres: true, images: true, trailers: true } } },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  add(userId: string, gameId: string) {
    return this.prisma.wishlist.upsert({
      where: { userId_gameId: { userId, gameId } },
      create: { userId, gameId },
      update: {},
      include: { game: true },
    });
  }

  remove(userId: string, gameId: string) {
    return this.prisma.wishlist.delete({
      where: { userId_gameId: { userId, gameId } },
    });
  }

  async reorder(userId: string, gameIds: string[]) {
    await this.prisma.$transaction(
      gameIds.map((gameId, index) =>
        this.prisma.wishlist.update({
          where: { userId_gameId: { userId, gameId } },
          data: { sortOrder: index },
        }),
      ),
    );
    return this.findForUser(userId);
  }
}
