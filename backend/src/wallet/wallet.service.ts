import { BadRequestException, Injectable } from '@nestjs/common';
import { PromoType, WalletTransactionType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WalletService {
  constructor(private readonly prisma: PrismaService) {}

  async getWallet(userId: string) {
    const wallet = await this.ensureWallet(userId);
    const transactions = await this.prisma.walletTransaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return { ...wallet, transactions };
  }

  async topUp(userId: string, amount: number, description = 'Alimentare portofel') {
    if (!amount || amount <= 0) {
      throw new BadRequestException('Suma trebuie sa fie pozitiva');
    }
    return this.applyTransaction(userId, WalletTransactionType.TOP_UP, amount, description);
  }

  async redeemPromo(userId: string, code: string) {
    const normalizedCode = code.trim().toUpperCase();
    const promo = await this.prisma.promoCode.findUnique({
      where: { code: normalizedCode },
      include: { redemptions: { where: { userId } } },
    });

    if (!promo) {
      throw new BadRequestException('Codul pentru portofel nu este valid');
    }

    if (!promo.isActive) {
      throw new BadRequestException('Codul pentru portofel este dezactivat');
    }

    if (promo.expiresAt < new Date()) {
      throw new BadRequestException('Codul pentru portofel a expirat');
    }

    if (promo.type !== PromoType.WALLET) {
      throw new BadRequestException('Acest cod este pentru reducere, nu pentru portofel');
    }

    if (promo.maxUses && promo.usedCount >= promo.maxUses) {
      throw new BadRequestException('Codul a atins limita de utilizari');
    }

    if (promo.redemptions.length > 0) {
      throw new BadRequestException('Ai folosit deja acest cod');
    }

    return this.prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.upsert({
        where: { userId },
        create: { userId, balance: promo.value },
        update: { balance: { increment: promo.value } },
      });

      await tx.promoCode.update({
        where: { id: promo.id },
        data: { usedCount: { increment: 1 } },
      });
      await tx.promoRedemption.create({
        data: { promoId: promo.id, userId },
      });

      const transaction = await tx.walletTransaction.create({
        data: {
          userId,
          type: WalletTransactionType.PROMO_CREDIT,
          amount: promo.value,
          balanceAfter: wallet.balance,
          description: `Cod portofel ${promo.code}`,
          reference: promo.code,
          metadata: { promoId: promo.id },
        },
      });

      return { wallet, transaction };
    });
  }

  async recordPurchase(userId: string, amount: number, orderId: string) {
    return this.applyTransaction(userId, WalletTransactionType.PURCHASE, -Math.abs(amount), `Achizitie comanda #${orderId.slice(0, 8)}`, orderId);
  }

  private async applyTransaction(userId: string, type: WalletTransactionType, amount: number, description: string, reference?: string) {
    return this.prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.upsert({
        where: { userId },
        create: { userId, balance: amount },
        update: { balance: { increment: amount } },
      });

      const transaction = await tx.walletTransaction.create({
        data: {
          userId,
          type,
          amount,
          balanceAfter: wallet.balance,
          description,
          reference,
        },
      });

      return { wallet, transaction };
    });
  }

  private ensureWallet(userId: string) {
    return this.prisma.wallet.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
  }
}
