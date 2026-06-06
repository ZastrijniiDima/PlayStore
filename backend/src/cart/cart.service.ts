import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async findForUser(userId: string) {
    const cart = await this.prisma.cart.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });

    return this.prisma.cart.findUnique({
      where: { id: cart.id },
      include: { items: { include: { game: { include: { images: true, category: true, genres: true } } } } },
    });
  }

  async add(userId: string, gameId: string, quantity = 1) {
    const cart = await this.prisma.cart.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });

    return this.prisma.cartItem.upsert({
      where: { cartId_gameId: { cartId: cart.id, gameId } },
      create: { cartId: cart.id, gameId, quantity },
      update: { quantity: { increment: quantity } },
      include: { game: true },
    });
  }

  async updateQuantity(userId: string, gameId: string, quantity: number) {
    const cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (!cart) {
      return null;
    }

    if (quantity <= 0) {
      return this.prisma.cartItem.delete({ where: { cartId_gameId: { cartId: cart.id, gameId } } });
    }

    return this.prisma.cartItem.update({
      where: { cartId_gameId: { cartId: cart.id, gameId } },
      data: { quantity },
      include: { game: true },
    });
  }

  async remove(userId: string, gameId: string) {
    const cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (!cart) {
      return null;
    }

    return this.prisma.cartItem.delete({ where: { cartId_gameId: { cartId: cart.id, gameId } } });
  }
}
