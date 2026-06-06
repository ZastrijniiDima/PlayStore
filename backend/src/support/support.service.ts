import { BadRequestException, Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationType, SupportTicketStatus } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SupportService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SupportService.name);
  private polling = false;
  private updateOffset = 0;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly notificationsService: NotificationsService,
  ) {}

  onModuleInit() {
    const token = this.getTelegramToken();
    const chatId = this.getTelegramChatId();
    const pollingEnabled = this.configService.get<string>('TELEGRAM_ENABLE_POLLING') !== 'false';

    if (token && chatId && pollingEnabled) {
      this.polling = true;
      void fetch(`https://api.telegram.org/bot${token}/deleteWebhook`).catch(() => undefined);
      void this.pollTelegram();
      this.logger.log('Telegram support polling started');
    }
  }

  onModuleDestroy() {
    this.polling = false;
  }

  async getMine(userId: string) {
    const ticket = await this.ensureTicket(userId);
    return this.getTicket(ticket.id, userId);
  }

  listAll() {
    return this.prisma.supportTicket.findMany({
      include: {
        user: { select: { id: true, nickname: true, email: true, avatarUrl: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async sendFromUser(userId: string, body: string) {
    const text = body.trim();
    if (!text) throw new BadRequestException('Mesajul nu poate fi gol');

    const ticket = await this.ensureTicket(userId);
    const message = await this.prisma.supportMessage.create({
      data: { ticketId: ticket.id, userId, body: text },
    });
    await this.prisma.supportTicket.update({
      where: { id: ticket.id },
      data: { status: SupportTicketStatus.OPEN, updatedAt: new Date() },
    });

    await this.forwardToTelegram(ticket.id, userId, text);
    return message;
  }

  async sendFromAdmin(ticketId: string, body: string) {
    const ticket = await this.prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException('Ticketul nu a fost gasit');

    const message = await this.prisma.supportMessage.create({
      data: { ticketId, fromAdmin: true, body: body.trim() },
    });
    await this.prisma.supportTicket.update({
      where: { id: ticketId },
      data: { status: SupportTicketStatus.PENDING, updatedAt: new Date() },
    });
    await this.notificationsService.create({
      userId: ticket.userId,
      type: NotificationType.SUPPORT_REPLY,
      title: 'Raspuns suport',
      body: 'Echipa GameVault ti-a raspuns la ticket.',
      link: '/support',
      metadata: { ticketId },
    });
    return message;
  }

  async receiveTelegramUpdate(update: any) {
    const allowedChatId = this.getTelegramChatId();
    const incomingChatId = String(update?.message?.chat?.id || update?.message?.from?.id || '');
    if (allowedChatId && incomingChatId && incomingChatId !== allowedChatId) {
      return { ok: true, ignored: true };
    }

    const text = update?.message?.text || '';
    const match = text.match(/^\/reply\s+([a-zA-Z0-9-]+)\s+([\s\S]+)/);
    if (!match) return { ok: true, ignored: true };
    const [, ticketId, message] = match;
    await this.sendFromAdmin(ticketId, message);
    return { ok: true };
  }

  private async ensureTicket(userId: string) {
    const existing = await this.prisma.supportTicket.findFirst({
      where: { userId, status: { not: SupportTicketStatus.CLOSED } },
      orderBy: { createdAt: 'desc' },
    });
    if (existing) return existing;
    return this.prisma.supportTicket.create({ data: { userId } });
  }

  private async getTicket(ticketId: string, userId?: string) {
    const ticket = await this.prisma.supportTicket.findFirst({
      where: { id: ticketId, ...(userId ? { userId } : {}) },
      include: {
        user: { select: { id: true, nickname: true, email: true, avatarUrl: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!ticket) throw new NotFoundException('Ticketul nu a fost gasit');
    return ticket;
  }

  private async forwardToTelegram(ticketId: string, userId: string, body: string) {
    const token = this.getTelegramToken();
    const chatId = this.getTelegramChatId();
    if (!token || !chatId) return;

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { nickname: true, email: true },
    });

    const text = [
      `Ticket: ${ticketId}`,
      `User: ${user?.nickname || userId} (${user?.email || userId})`,
      '',
      body,
      '',
      `Raspunde cu: /reply ${ticketId} mesajul tau`,
    ].join('\n');

    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
    }).catch(() => undefined);
  }

  private getTelegramToken() {
    return this.configService.get<string>('TELEGRAM_BOT_TOKEN') || '';
  }

  private getTelegramChatId() {
    return (
      this.configService.get<string>('TELEGRAM_SUPPORT_CHAT_ID') ||
      this.configService.get<string>('TELEGRAM_ADMIN_CHAT_ID') ||
      this.configService.get<string>('TELEGRAM_ADMIN_ID') ||
      ''
    );
  }

  private async pollTelegram() {
    const token = this.getTelegramToken();
    while (this.polling) {
      try {
        const response = await fetch(
          `https://api.telegram.org/bot${token}/getUpdates?timeout=25&offset=${this.updateOffset}`,
        );
        const payload = await response.json();
        if (payload?.ok && Array.isArray(payload.result)) {
          for (const update of payload.result) {
            this.updateOffset = Math.max(this.updateOffset, Number(update.update_id) + 1);
            await this.receiveTelegramUpdate(update);
          }
        }
      } catch (error) {
        this.logger.warn('Telegram polling failed');
        await new Promise((resolve) => setTimeout(resolve, 5000));
      }
    }
  }
}
