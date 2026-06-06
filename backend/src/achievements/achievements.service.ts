import { Injectable } from '@nestjs/common';
import { AchievementEvent, NotificationType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class AchievementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async awardXp(userId: string, xp: number) {
    const current = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { experience: true, accountLevel: true },
    });
    if (!current) return null;

    let experience = current.experience + xp;
    let accountLevel = current.accountLevel;
    let nextLevelXp = this.nextLevelXp(accountLevel);

    while (experience >= nextLevelXp) {
      experience -= nextLevelXp;
      accountLevel += 1;
      nextLevelXp = this.nextLevelXp(accountLevel);
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: { experience, accountLevel },
      select: { id: true, accountLevel: true, experience: true },
    });
  }

  async track(userId: string, event: AchievementEvent, progress: number) {
    const achievement = await this.prisma.achievement.findFirst({ where: { event } });
    if (!achievement) return null;

    const current = await this.prisma.userAchievement.findUnique({
      where: { userId_achievementId: { userId, achievementId: achievement.id } },
    });

    const wasCompleted = Boolean(current?.completedAt);
    const completedAt = progress >= achievement.threshold ? current?.completedAt || new Date() : null;
    const entry = await this.prisma.userAchievement.upsert({
      where: { userId_achievementId: { userId, achievementId: achievement.id } },
      create: {
        userId,
        achievementId: achievement.id,
        progress,
        completedAt,
      },
      update: {
        progress: Math.max(progress, current?.progress || 0),
        completedAt,
      },
      include: { achievement: true },
    });

    if (!wasCompleted && entry.completedAt) {
      await this.notificationsService.create({
        userId,
        type: NotificationType.ACHIEVEMENT_UNLOCKED,
        title: 'Achievement deblocat',
        body: achievement.name,
        link: '/profile#achievements',
        metadata: { achievementId: achievement.id },
      });
    }

    return entry;
  }

  async trackPurchase(userId: string) {
    const [libraryCount, spend] = await Promise.all([
      this.prisma.library.count({ where: { userId } }),
      this.prisma.order.aggregate({
        where: { userId, status: { in: ['PAID', 'COMPLETED'] } },
        _sum: { totalAmount: true },
      }),
    ]);

    await Promise.all([
      this.track(userId, AchievementEvent.FIRST_PURCHASE, libraryCount),
      this.track(userId, AchievementEvent.TEN_GAMES_PURCHASED, libraryCount),
      this.track(userId, AchievementEvent.SPENT_1000_MDL, Math.floor(spend._sum.totalAmount || 0)),
    ]);
  }

  private nextLevelXp(level: number) {
    return Math.max(100, level * 500);
  }
}
