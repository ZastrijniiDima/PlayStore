import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { NotificationType, OrderStatus, PromoType } from '@prisma/client';
import { AchievementsService } from '../achievements/achievements.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import { CreateOrderDto } from './dto/create-order.dto';

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly achievementsService: AchievementsService,
    private readonly notificationsService: NotificationsService,
    private readonly walletService: WalletService,
  ) {}

  findAll() {
    return this.prisma.order.findMany({
      include: { user: true, orderItems: { include: { game: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { user: true, orderItems: { include: { game: true } } },
    });
    if (!order) {
      throw new NotFoundException('Comanda nu a fost gasita');
    }
    return order;
  }

  async create(dto: CreateOrderDto) {
    if (!dto.orderItems.length) {
      throw new BadRequestException('Comanda trebuie sa contina cel putin un joc');
    }

    const aggregatedItems = new Map<string, number>();
    dto.orderItems.forEach((item) => {
      const gameId = item.gameId || item.productId;
      if (!gameId) {
        throw new BadRequestException('Fiecare articol trebuie sa contina gameId');
      }
      aggregatedItems.set(gameId, (aggregatedItems.get(gameId) || 0) + item.quantity);
    });

    const gameIds = [...aggregatedItems.keys()];
    const games = await this.prisma.game.findMany({ where: { id: { in: gameIds } } });

    if (games.length !== gameIds.length) {
      throw new BadRequestException('Unul sau mai multe jocuri nu au fost gasite');
    }

    const gameMap = new Map(games.map((game) => [game.id, game]));
    const orderItemData = gameIds.map((gameId) => {
      const game = gameMap.get(gameId);
      const quantity = aggregatedItems.get(gameId) || 1;

      if (!game || !game.isAvailable) {
        throw new BadRequestException(`${game?.title || 'Jocul'} nu este disponibil`);
      }

      return {
        gameId,
        quantity,
        price: game.discountPrice ?? game.price,
      };
    });

    const subtotalAmount = orderItemData.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const promo = dto.promoCode ? await this.findUsablePromo(dto.promoCode, dto.userId) : null;
    const discountAmount = promo ? this.calculatePromoDiscount(subtotalAmount, promo) : 0;
    const totalAmount = Math.max(0, subtotalAmount - discountAmount);

    const createdOrder = await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          userId: dto.userId || null,
          customerName: dto.customerName,
          customerEmail: dto.customerEmail,
          customerPhone: dto.customerPhone,
          promoCode: promo?.code,
          discountAmount,
          totalAmount,
          status: OrderStatus.COMPLETED,
          orderItems: { create: orderItemData },
        },
        include: { orderItems: { include: { game: true } } },
      });

      if (dto.userId) {
        await Promise.all(
          gameIds.map((gameId) =>
            tx.library.upsert({
              where: { userId_gameId: { userId: dto.userId!, gameId } },
              create: { userId: dto.userId!, gameId },
              update: {},
            }),
          ),
        );

        await tx.cartItem.deleteMany({
          where: { cart: { userId: dto.userId }, gameId: { in: gameIds } },
        });
      }

      if (promo) {
        await tx.promoCode.update({
          where: { id: promo.id },
          data: { usedCount: { increment: 1 } },
        });
        if (dto.userId) {
          await tx.promoRedemption.create({
            data: { promoId: promo.id, userId: dto.userId, orderId: order.id },
          });
        }
      }

      return order;
    });

    if (dto.userId) {
      const xp = Math.max(25, Math.round(totalAmount / 5));
      await Promise.all([
        this.achievementsService.awardXp(dto.userId, xp),
        this.achievementsService.trackPurchase(dto.userId),
        this.walletService.recordPurchase(dto.userId, totalAmount, createdOrder.id),
        this.notificationsService.create({
          userId: dto.userId,
          type: NotificationType.PURCHASE,
          title: 'Achizitie finalizata',
          body: `Comanda #${createdOrder.id.slice(0, 8)} a fost adaugata in biblioteca.`,
          link: '/profile#orders',
          metadata: { orderId: createdOrder.id },
        }),
      ]);
    }

    return createdOrder;
  }

  async updateStatus(orderId: string, status: OrderStatus) {
    await this.findOne(orderId);
    return this.prisma.order.update({
      where: { id: orderId },
      data: { status },
      include: { user: true, orderItems: { include: { game: true } } },
    });
  }

  private async findUsablePromo(code: string, userId?: string) {
    const promo = await this.prisma.promoCode.findUnique({
      where: { code: code.trim().toUpperCase() },
      include: userId ? { redemptions: { where: { userId } } } : undefined,
    });

    if (!promo || !promo.isActive || promo.expiresAt < new Date() || promo.type === PromoType.WALLET) {
      throw new BadRequestException('Codul promotional nu este valid');
    }

    if (promo.maxUses && promo.usedCount >= promo.maxUses) {
      throw new BadRequestException('Codul promotional a atins limita de utilizari');
    }

    if ('redemptions' in promo && promo.redemptions.length > 0) {
      throw new BadRequestException('Ai folosit deja acest cod promotional');
    }

    return promo;
  }

  private calculatePromoDiscount(total: number, promo: { type: PromoType; value: number }) {
    if (promo.type === PromoType.PERCENT) {
      return Math.min(total, (total * promo.value) / 100);
    }

    return Math.min(total, promo.value);
  }
}
