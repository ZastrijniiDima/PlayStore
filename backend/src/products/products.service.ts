import { Injectable, NotFoundException } from '@nestjs/common';
import { NotificationType, Prisma } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

const gameInclude = {
  category: true,
  genres: true,
  images: { orderBy: { sortOrder: 'asc' as const } },
  trailers: true,
  reviews: { include: { user: { select: { id: true, nickname: true, avatarUrl: true, firstName: true, lastName: true } } } },
  achievements: true,
  priceHistory: { orderBy: { changedAt: 'desc' as const }, take: 10 },
};

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async findAll(params?: {
    search?: string;
    genre?: string;
    category?: string;
    sort?: string;
    minPrice?: number;
    maxPrice?: number;
    discounted?: boolean;
    page?: number;
    limit?: number;
  }) {
    const where: Prisma.GameWhereInput = {
      isAvailable: true,
    };

    if (params?.search) {
      where.OR = [
        { title: { contains: params.search, mode: 'insensitive' } },
        { developer: { contains: params.search, mode: 'insensitive' } },
        { publisher: { contains: params.search, mode: 'insensitive' } },
        { genres: { some: { name: { contains: params.search, mode: 'insensitive' } } } },
      ];
    }

    if (params?.genre) {
      where.genres = { some: { slug: params.genre } };
    }

    if (params?.category) {
      where.category = { slug: params.category };
    }

    if (params?.discounted) {
      where.discountPercent = { gt: 0 };
    }

    if (params?.minPrice !== undefined || params?.maxPrice !== undefined) {
      where.OR = [
        {
          discountPrice: {
            gte: params.minPrice,
            lte: params.maxPrice,
          },
        },
        {
          discountPrice: null,
          price: {
            gte: params.minPrice,
            lte: params.maxPrice,
          },
        },
      ];
    }

    const orderBy = this.getOrderBy(params?.sort);
    const page = Math.max(1, params?.page || 1);
    const limit = Math.min(60, Math.max(1, params?.limit || 60));

    return this.prisma.game.findMany({
      where,
      include: gameInclude,
      orderBy,
      skip: params?.page ? (page - 1) * limit : undefined,
      take: params?.page ? limit : undefined,
    });
  }

  findFeatured() {
    return this.prisma.game.findMany({
      where: { isFeatured: true, isAvailable: true },
      include: gameInclude,
      orderBy: [{ popularity: 'desc' }, { createdAt: 'desc' }],
      take: 8,
    });
  }

  async findOne(id: string) {
    const game = await this.prisma.game.findUnique({
      where: { id },
      include: gameInclude,
    });
    if (!game) {
      throw new NotFoundException('Jocul nu a fost găsit');
    }
    return this.withRelatedGames(game);
  }

  async findBySlug(slug: string) {
    const game = await this.prisma.game.findUnique({
      where: { slug },
      include: gameInclude,
    });
    if (!game) {
      throw new NotFoundException('Jocul nu a fost găsit');
    }
    return this.withRelatedGames(game);
  }

  async create(dto: CreateProductDto) {
    const imageUrls = this.getImageUrls(dto);
    const created = await this.prisma.game.create({
      data: {
        title: dto.title || dto.name || '',
        slug: dto.slug,
        description: dto.description,
        shortDescription: dto.shortDescription,
        mainImage: dto.mainImage || imageUrls[0] || '',
        price: dto.price,
        discountPrice: dto.discountPrice ?? null,
        discountPercent: dto.discountPercent ?? this.calculateDiscountPercent(dto.price, dto.discountPrice),
        promotionExpiresAt: dto.promotionExpiresAt ? new Date(dto.promotionExpiresAt) : null,
        publisher: dto.publisher || dto.brand || '',
        developer: dto.developer || dto.brand || '',
        releaseDate: new Date(dto.releaseDate),
        rating: dto.rating ?? 0,
        popularity: dto.popularity ?? 0,
        categoryId: dto.categoryId,
        minimumOs: dto.minimumOs,
        minimumCpu: dto.minimumCpu,
        minimumRam: dto.minimumRam,
        minimumGpu: dto.minimumGpu,
        minimumStorage: dto.minimumStorage,
        isFeatured: dto.isFeatured ?? false,
        isAvailable: dto.isAvailable ?? true,
        genres: dto.genreIds?.length
          ? { connect: dto.genreIds.map((id) => ({ id })) }
          : undefined,
        images: {
          create: imageUrls.map((url, index) => ({
            url,
            alt: `${dto.title || dto.name} screenshot ${index + 1}`,
            sortOrder: index,
          })),
        },
        trailers: dto.trailerYoutubeId
          ? { create: [{ youtubeId: dto.trailerYoutubeId, title: `${dto.title || dto.name} trailer` }] }
          : undefined,
        priceHistory: { create: [{ price: dto.discountPrice ?? dto.price }] },
      },
      include: gameInclude,
    });

    return created;
  }

  async update(id: string, dto: UpdateProductDto) {
    const previous = await this.prisma.game.findUnique({ where: { id }, include: { wishlistItems: { select: { userId: true } } } });
    if (!previous) {
      throw new NotFoundException('Jocul nu a fost gasit');
    }
    const imageUrls = this.getImageUrls(dto);

    const updated = await this.prisma.$transaction(async (tx) => {
      if (imageUrls.length > 0) {
        await tx.gameImage.deleteMany({ where: { gameId: id } });
      }

      if (dto.trailerYoutubeId !== undefined) {
        await tx.trailer.deleteMany({ where: { gameId: id } });
      }

      const data: Prisma.GameUpdateInput = {
        title: dto.title ?? dto.name,
        slug: dto.slug,
        description: dto.description,
        shortDescription: dto.shortDescription,
        mainImage: dto.mainImage ?? imageUrls[0],
        price: dto.price,
        discountPrice: dto.discountPrice,
        discountPercent:
          dto.discountPercent ?? (dto.price !== undefined ? this.calculateDiscountPercent(dto.price, dto.discountPrice) : undefined),
        promotionExpiresAt: dto.promotionExpiresAt ? new Date(dto.promotionExpiresAt) : dto.promotionExpiresAt,
        publisher: dto.publisher ?? dto.brand,
        developer: dto.developer ?? dto.brand,
        releaseDate: dto.releaseDate ? new Date(dto.releaseDate) : undefined,
        rating: dto.rating,
        popularity: dto.popularity,
        minimumOs: dto.minimumOs,
        minimumCpu: dto.minimumCpu,
        minimumRam: dto.minimumRam,
        minimumGpu: dto.minimumGpu,
        minimumStorage: dto.minimumStorage,
        isFeatured: dto.isFeatured,
        isAvailable: dto.isAvailable,
        category: dto.categoryId ? { connect: { id: dto.categoryId } } : undefined,
        genres: dto.genreIds ? { set: dto.genreIds.map((genreId) => ({ id: genreId })) } : undefined,
        images: imageUrls.length
          ? {
              create: imageUrls.map((url, index) => ({
                url,
                alt: `${dto.title || dto.name || 'Joc'} screenshot ${index + 1}`,
                sortOrder: index,
              })),
            }
          : undefined,
        trailers:
          dto.trailerYoutubeId !== undefined && dto.trailerYoutubeId
            ? { create: [{ youtubeId: dto.trailerYoutubeId, title: `${dto.title || dto.name || 'Joc'} trailer` }] }
            : undefined,
      };

      const game = await tx.game.update({
        where: { id },
        data,
        include: gameInclude,
      });

      if (dto.price !== undefined || dto.discountPrice !== undefined) {
        await tx.priceHistory.create({
          data: { gameId: id, price: dto.discountPrice ?? dto.price ?? game.price },
        });
      }

      return game;
    });

    await this.notifyWishlistDiscount(previous, updated);
    return updated;
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.game.delete({ where: { id } });
  }

  async recalculateRating(gameId: string) {
    const aggregate = await this.prisma.review.aggregate({
      where: { gameId },
      _avg: { rating: true },
    });

    return this.prisma.game.update({
      where: { id: gameId },
      data: { rating: aggregate._avg.rating || 0 },
    });
  }

  private getOrderBy(sort?: string): Prisma.GameOrderByWithRelationInput[] {
    if (sort === 'price-asc') return [{ discountPrice: 'asc' }, { price: 'asc' }];
    if (sort === 'price-desc') return [{ discountPrice: 'desc' }, { price: 'desc' }];
    if (sort === 'rating') return [{ rating: 'desc' }];
    if (sort === 'popular') return [{ popularity: 'desc' }];
    if (sort === 'release') return [{ releaseDate: 'desc' }];
    if (sort === 'discount') return [{ discountPercent: 'desc' }];
    return [{ createdAt: 'desc' }];
  }

  private getImageUrls(dto: Partial<CreateProductDto>) {
    const urls = [dto.mainImage, ...(dto.images || []), ...(dto.galleryImages || [])].filter(Boolean) as string[];
    return [...new Set(urls)];
  }

  private calculateDiscountPercent(price?: number, discountPrice?: number | null) {
    if (!price || !discountPrice || discountPrice >= price) {
      return 0;
    }
    return Math.round(((price - discountPrice) / price) * 100);
  }

  private async withRelatedGames(game: Prisma.GameGetPayload<{ include: typeof gameInclude }>) {
    const genreIds = game.genres.map((genre) => genre.id);
    const [similarGames, sameGenreGames, samePublisherGames] = await Promise.all([
      this.prisma.game.findMany({
        where: {
          id: { not: game.id },
          isAvailable: true,
          categoryId: game.categoryId,
        },
        include: gameInclude,
        take: 6,
        orderBy: [{ rating: 'desc' }, { popularity: 'desc' }],
      }),
      this.prisma.game.findMany({
        where: {
          id: { not: game.id },
          isAvailable: true,
          genres: { some: { id: { in: genreIds } } },
        },
        include: gameInclude,
        take: 6,
        orderBy: [{ rating: 'desc' }, { popularity: 'desc' }],
      }),
      this.prisma.game.findMany({
        where: {
          id: { not: game.id },
          isAvailable: true,
          publisher: game.publisher,
        },
        include: gameInclude,
        take: 6,
        orderBy: [{ releaseDate: 'desc' }],
      }),
    ]);

    return { ...game, similarGames, sameGenreGames, samePublisherGames };
  }

  private async notifyWishlistDiscount(
    previous: { id: string; title: string; price: number; discountPrice: number | null; wishlistItems: Array<{ userId: string }> },
    updated: { id: string; slug: string; title: string; price: number; discountPrice: number | null; discountPercent: number },
  ) {
    const oldEffectivePrice = previous.discountPrice ?? previous.price;
    const newEffectivePrice = updated.discountPrice ?? updated.price;
    if (newEffectivePrice >= oldEffectivePrice || updated.discountPercent <= 0) return;

    await this.notificationsService.createMany(
      previous.wishlistItems.map((item) => ({
        userId: item.userId,
        type: NotificationType.WISHLIST_DISCOUNT,
        title: 'Reducere in wishlist',
        body: `${updated.title} are acum reducere de ${updated.discountPercent}%.`,
        link: `/product/${updated.slug}`,
        metadata: { gameId: updated.id },
      })),
    );
  }
}
