import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class LibraryService {
  constructor(private readonly prisma: PrismaService) {}

  findForUser(userId: string, query?: string, genre?: string) {
    return this.prisma.library.findMany({
      where: {
        userId,
        game: {
          title: query ? { contains: query, mode: 'insensitive' } : undefined,
          genres: genre ? { some: { slug: genre } } : undefined,
        },
      },
      include: { game: { include: { category: true, genres: true, images: true, achievements: true } } },
      orderBy: { purchasedAt: 'desc' },
    });
  }
}
