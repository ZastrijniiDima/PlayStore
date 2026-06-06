import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AchievementsService } from './achievements.service';

@Module({
  imports: [PrismaModule, NotificationsModule],
  providers: [AchievementsService],
  exports: [AchievementsService],
})
export class AchievementsModule {}
