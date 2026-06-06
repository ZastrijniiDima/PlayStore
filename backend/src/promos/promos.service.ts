import { Injectable } from '@nestjs/common';
import { NotificationType, Prisma, PromoType } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PromosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  findAll() {
    return this.prisma.promoCode.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async create(data: {
    code: string;
    type: PromoType;
    value: number;
    expiresAt: string;
    isActive?: boolean;
    maxUses?: number;
  }) {
    const payload: Prisma.PromoCodeCreateInput = {
      code: data.code.trim().toUpperCase(),
      type: data.type,
      value: Number(data.value),
      expiresAt: new Date(data.expiresAt),
      isActive: data.isActive ?? true,
      maxUses: data.maxUses ? Number(data.maxUses) : null,
    };

    const promo = await this.prisma.promoCode.create({ data: payload });
    const users = await this.prisma.user.findMany({ select: { id: true } });
    await this.notificationsService.createMany(
      users.map((user) => ({
        userId: user.id,
        type: NotificationType.PROMO_CODE,
        title: 'Cod promo nou',
        body: `${promo.code} este disponibil in GameVault.`,
        link: promo.type === PromoType.WALLET ? '/wallet' : '/catalog',
        metadata: { promoId: promo.id },
      })),
    );
    return promo;
  }
}
