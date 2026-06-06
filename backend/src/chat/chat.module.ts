import { Module } from '@nestjs/common';
import { AchievementsModule } from '../achievements/achievements.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { PrismaModule } from '../prisma/prisma.module';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';

@Module({
  imports: [PrismaModule, NotificationsModule, AchievementsModule],
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}
