import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AchievementEvent, NotificationType } from '@prisma/client';
import { AchievementsService } from '../achievements/achievements.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

const participantUserSelect = {
  id: true,
  nickname: true,
  avatarUrl: true,
  accountLevel: true,
  isOnline: true,
};

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly achievementsService: AchievementsService,
  ) {}

  list(userId: string) {
    return this.prisma.conversation.findMany({
      where: { participants: { some: { userId } } },
      include: {
        participants: { include: { user: { select: participantUserSelect } } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1, include: { sender: { select: participantUserSelect } } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findOrCreateDirect(userId: string, otherUserId: string) {
    if (userId === otherUserId) throw new BadRequestException('Nu poti porni chat cu tine');

    const existing = await this.prisma.conversation.findFirst({
      where: {
        isGroup: false,
        AND: [
          { participants: { some: { userId } } },
          { participants: { some: { userId: otherUserId } } },
        ],
      },
      include: { participants: true },
    });
    if (existing && existing.participants.length === 2) return existing;

    return this.prisma.conversation.create({
      data: {
        participants: {
          create: [{ userId }, { userId: otherUserId }],
        },
      },
      include: { participants: true },
    });
  }

  async messages(userId: string, conversationId: string) {
    await this.assertParticipant(userId, conversationId);
    return this.prisma.privateMessage.findMany({
      where: { conversationId },
      include: { sender: { select: participantUserSelect } },
      orderBy: { createdAt: 'asc' },
      take: 200,
    });
  }

  async send(userId: string, conversationId: string, body: string) {
    const text = body.trim();
    if (!text) throw new BadRequestException('Mesajul nu poate fi gol');

    const conversation = await this.assertParticipant(userId, conversationId);
    const message = await this.prisma.privateMessage.create({
      data: { conversationId, senderId: userId, body: text },
      include: { sender: { select: participantUserSelect } },
    });

    await this.prisma.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });

    const sender = conversation.participants.find((participant) => participant.userId === userId)?.user;
    const recipients = conversation.participants.filter((participant) => participant.userId !== userId);
    await Promise.all([
      ...recipients.map((recipient) =>
        this.notificationsService.create({
          userId: recipient.userId,
          type: NotificationType.PRIVATE_MESSAGE,
          title: 'Mesaj nou',
          body: `${sender?.nickname || 'Un utilizator'} ti-a trimis un mesaj.`,
          link: '/community?tab=chat',
          metadata: { conversationId },
        }),
      ),
      this.achievementsService.track(userId, AchievementEvent.FIRST_MESSAGE, 1),
    ]);

    return message;
  }

  async markRead(userId: string, conversationId: string) {
    await this.assertParticipant(userId, conversationId);
    return this.prisma.conversationParticipant.update({
      where: { conversationId_userId: { conversationId, userId } },
      data: { lastReadAt: new Date() },
    });
  }

  private async assertParticipant(userId: string, conversationId: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { participants: { include: { user: { select: participantUserSelect } } } },
    });
    if (!conversation) throw new NotFoundException('Conversatia nu a fost gasita');
    if (!conversation.participants.some((participant) => participant.userId === userId)) {
      throw new ForbiddenException('Nu ai acces la aceasta conversatie');
    }
    return conversation;
  }
}
