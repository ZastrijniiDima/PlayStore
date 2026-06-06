import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const DEFAULT_GENRES = [
  'Action',
  'Adventure',
  'RPG',
  'FPS',
  'Racing',
  'Horror',
  'Strategy',
  'Simulation',
  'Open World',
  'Multiplayer',
  'Indie',
];

@Injectable()
export class GenresService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const count = await this.prisma.genre.count();
    if (count === 0) {
      await this.prisma.genre.createMany({
        data: DEFAULT_GENRES.map((name) => ({
          name,
          slug: name.toLowerCase().replace(/\s+/g, '-'),
        })),
        skipDuplicates: true,
      });
    }

    return this.prisma.genre.findMany({ orderBy: { name: 'asc' } });
  }
}
