import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AchievementEvent, FriendStatus, NotificationType } from '@prisma/client';
import { AchievementsService } from '../achievements/achievements.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

const publicUserSelect = {
  id: true,
  nickname: true,
  avatarUrl: true,
  bannerUrl: true,
  profileDescription: true,
  accountLevel: true,
  experience: true,
  createdAt: true,
  libraryItems: { select: { id: true } },
};

@Injectable()
export class FriendsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly achievementsService: AchievementsService,
  ) {}

  search(userId: string, query: string) {
    const nickname = query.trim();
    if (nickname.length < 2) return [];
    return this.prisma.user.findMany({
      where: {
        id: { not: userId },
        nickname: { contains: nickname, mode: 'insensitive' },
      },
      select: publicUserSelect,
      take: 12,
      orderBy: { nickname: 'asc' },
    });
  }

  async publicProfile(viewerId: string | undefined, userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...publicUserSelect,
        receivedFriends: {
          where: { status: FriendStatus.ACCEPTED },
          include: { requester: { select: publicUserSelect } },
          take: 24,
        },
        sentFriendships: {
          where: { status: FriendStatus.ACCEPTED },
          include: { addressee: { select: publicUserSelect } },
          take: 24,
        },
      },
    });
    if (!user) throw new NotFoundException('Utilizatorul nu a fost gasit');

    const relationship = viewerId
      ? await this.findRelationship(viewerId, userId)
      : null;

    return {
      ...user,
      ownedGamesCount: user.libraryItems.length,
      friends: [
        ...user.receivedFriends.map((friendship) => friendship.requester),
        ...user.sentFriendships.map((friendship) => friendship.addressee),
      ],
      relationship,
    };
  }

  async list(userId: string) {
    const rows = await this.prisma.friend.findMany({
      where: {
        status: FriendStatus.ACCEPTED,
        OR: [{ requesterId: userId }, { addresseeId: userId }],
      },
      include: {
        requester: { select: publicUserSelect },
        addressee: { select: publicUserSelect },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return rows.map((row) => ({
      ...row,
      friend: row.requesterId === userId ? row.addressee : row.requester,
    }));
  }

  pending(userId: string) {
    return this.prisma.friend.findMany({
      where: { addresseeId: userId, status: FriendStatus.PENDING },
      include: { requester: { select: publicUserSelect } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async request(userId: string, addresseeId: string) {
    if (userId === addresseeId) {
      throw new BadRequestException('Nu iti poti trimite cerere singur');
    }

    const addressee = await this.prisma.user.findUnique({ where: { id: addresseeId } });
    if (!addressee) throw new NotFoundException('Utilizatorul nu a fost gasit');

    const reverse = await this.prisma.friend.findUnique({
      where: { requesterId_addresseeId: { requesterId: addresseeId, addresseeId: userId } },
    });
    if (reverse?.status === FriendStatus.PENDING) {
      return this.accept(userId, reverse.id);
    }
    if (reverse?.status === FriendStatus.ACCEPTED) return reverse;

    const friendship = await this.prisma.friend.upsert({
      where: { requesterId_addresseeId: { requesterId: userId, addresseeId } },
      create: { requesterId: userId, addresseeId },
      update: { status: FriendStatus.PENDING },
      include: { requester: { select: { nickname: true } } },
    });

    await this.notificationsService.create({
      userId: addresseeId,
      type: NotificationType.FRIEND_REQUEST,
      title: 'Cerere de prietenie',
      body: `${friendship.requester.nickname} vrea sa fie prieten cu tine.`,
      link: '/community',
    });

    return friendship;
  }

  async accept(userId: string, friendshipId: string) {
    const friendship = await this.prisma.friend.findUnique({
      where: { id: friendshipId },
      include: { requester: true, addressee: true },
    });
    if (!friendship || friendship.addresseeId !== userId) {
      throw new NotFoundException('Cererea nu a fost gasita');
    }

    const updated = await this.prisma.friend.update({
      where: { id: friendshipId },
      data: { status: FriendStatus.ACCEPTED },
      include: { requester: { select: publicUserSelect }, addressee: { select: publicUserSelect } },
    });

    await Promise.all([
      this.notificationsService.create({
        userId: friendship.requesterId,
        type: NotificationType.FRIEND_ACCEPTED,
        title: 'Prieten nou',
        body: `${friendship.addressee.nickname} ti-a acceptat cererea.`,
        link: `/users/${friendship.addresseeId}`,
      }),
      this.achievementsService.track(friendship.requesterId, AchievementEvent.FIRST_FRIEND, 1),
      this.achievementsService.track(friendship.addresseeId, AchievementEvent.FIRST_FRIEND, 1),
    ]);

    return updated;
  }

  reject(userId: string, friendshipId: string) {
    return this.prisma.friend.delete({
      where: { id: friendshipId, addresseeId: userId },
    });
  }

  remove(userId: string, friendId: string) {
    return this.prisma.friend.deleteMany({
      where: {
        status: FriendStatus.ACCEPTED,
        OR: [
          { requesterId: userId, addresseeId: friendId },
          { requesterId: friendId, addresseeId: userId },
        ],
      },
    });
  }

  private async findRelationship(viewerId: string, userId: string) {
    if (viewerId === userId) return { status: 'SELF' };
    const friendship = await this.prisma.friend.findFirst({
      where: {
        OR: [
          { requesterId: viewerId, addresseeId: userId },
          { requesterId: userId, addresseeId: viewerId },
        ],
      },
    });
    return friendship
      ? { id: friendship.id, status: friendship.status, requesterId: friendship.requesterId, addresseeId: friendship.addresseeId }
      : null;
  }
}
