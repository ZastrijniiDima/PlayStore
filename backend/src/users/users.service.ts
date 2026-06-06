import { BadRequestException, Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export const DEFAULT_AVATAR_URL = '/incognito-avatar.svg';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  normalizeNickname(value: string) {
    return value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .replace(/\d+$/g, '');
  }

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async checkNickname(nickname: string) {
    const clean = nickname.trim();
    const nicknameKey = this.normalizeNickname(clean);

    if (clean.length < 3 || nicknameKey.length < 3) {
      return {
        available: false,
        reason: 'Nickname-ul trebuie să aibă cel puțin 3 caractere relevante.',
        similar: [],
      };
    }

    const similarUsers = await this.prisma.user.findMany({
      where: {
        OR: [
          { nickname: { equals: clean, mode: 'insensitive' } },
          { nicknameKey },
          { nicknameKey: { startsWith: nicknameKey } },
          { nicknameKey: { endsWith: nicknameKey } },
        ],
      },
      select: { nickname: true },
      take: 5,
    });

    return {
      available: similarUsers.length === 0,
      reason: similarUsers.length > 0 ? 'Nickname-ul este deja folosit sau prea similar cu unul existent.' : null,
      similar: similarUsers.map((user) => user.nickname),
    };
  }

  async assertNicknameAvailable(nickname: string) {
    const result = await this.checkNickname(nickname);
    if (!result.available) {
      throw new BadRequestException(result.reason);
    }
  }

  create(data: {
    email: string;
    password: string;
    nickname: string;
    role: Role;
    firstName?: string;
    lastName?: string;
    birthDate?: Date | null;
    phone?: string;
  }) {
    const nickname = data.nickname.trim();
    return this.prisma.user.create({
      data: {
        email: data.email,
        password: data.password,
        nickname,
        nicknameKey: this.normalizeNickname(nickname),
        firstName: data.firstName || '',
        lastName: data.lastName || '',
        birthDate: data.birthDate || null,
        phone: data.phone || '',
        role: data.role,
        accountLevel: 1,
        experience: 0,
      },
    });
  }

  async getProfile(id: string) {
    const profile = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        nickname: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        firstName: true,
        lastName: true,
        birthDate: true,
        phone: true,
        avatarUrl: true,
        bannerUrl: true,
        profileDescription: true,
        accountLevel: true,
        experience: true,
        wallet: true,
        libraryItems: { include: { game: { include: { images: true, genres: true, category: true } } }, orderBy: { purchasedAt: 'desc' } },
        wishlistItems: { include: { game: { include: { images: true, genres: true, category: true } } }, orderBy: { createdAt: 'desc' } },
        orders: { include: { orderItems: { include: { game: true } } }, orderBy: { createdAt: 'desc' } },
        reviews: { include: { game: true }, orderBy: { createdAt: 'desc' } },
        achievements: { include: { achievement: true }, orderBy: { completedAt: 'desc' } },
        sentFriendships: {
          where: { status: 'ACCEPTED' },
          include: { addressee: { select: { id: true, nickname: true, avatarUrl: true, accountLevel: true } } },
        },
        receivedFriends: {
          where: { status: 'ACCEPTED' },
          include: { requester: { select: { id: true, nickname: true, avatarUrl: true, accountLevel: true } } },
        },
      },
    });

    if (!profile) return null;
    return {
      ...profile,
      avatarUrl: profile.avatarUrl || DEFAULT_AVATAR_URL,
      friends: [
        ...profile.sentFriendships.map((friendship) => ({
          ...friendship.addressee,
          avatarUrl: friendship.addressee.avatarUrl || DEFAULT_AVATAR_URL,
        })),
        ...profile.receivedFriends.map((friendship) => ({
          ...friendship.requester,
          avatarUrl: friendship.requester.avatarUrl || DEFAULT_AVATAR_URL,
        })),
      ],
    };
  }

  updateProfile(
    id: string,
    data: {
      firstName?: string;
      lastName?: string;
      birthDate?: Date;
      phone?: string;
      avatarUrl?: string;
      bannerUrl?: string;
      profileDescription?: string;
    },
  ) {
    return this.prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        email: true,
        nickname: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        firstName: true,
        lastName: true,
        birthDate: true,
        phone: true,
        avatarUrl: true,
        bannerUrl: true,
        profileDescription: true,
        accountLevel: true,
        experience: true,
      },
    });
  }
}
