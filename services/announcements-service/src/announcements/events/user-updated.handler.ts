import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload, Ctx, KafkaContext } from '@nestjs/microservices';
import { PrismaClient } from '@generated/prisma';
import { KAFKA_EVENTS, KafkaMessage } from '@lebonplan/shared-kafka';

// Typage fort de l'événement
export interface UserUpdatedEvent {
  userId: number;
  username: string;
  email: string;
  profilePicture?: string;
  rate: number;
  rateCount: number;
  occurredAt: string;
}

@Controller()
export class UserUpdatedHandler {
  private readonly logger = new Logger(UserUpdatedHandler.name);

  constructor(private readonly prisma: PrismaClient) { }

  @EventPattern(KAFKA_EVENTS['users-service'].USER_UPDATED)
  async handleUserUpdated(
    @Payload() message: KafkaMessage,
    @Ctx() context: KafkaContext
  ): Promise<void> {
    // Vérifie que le payload est bien du bon type
    if (!this.isUserUpdatedEvent(message.payload)) {
      this.logger.warn('❌ Payload USER_UPDATED invalide ou mal formé.');
      return;
    }

    const { userId, username, email, profilePicture, rate, rateCount } =
      message.payload;

    this.logger.log(`🔁 Mise à jour des annonces pour user #${userId}`);

    await this.prisma.$runCommandRaw({
      update: 'Announcement',
      updates: [
        {
          q: { 'seller.id': userId },
          u: {
            $set: {
              'seller.username': username,
              'seller.email': email,
              'seller.profilePicture': profilePicture ?? null,
              'seller.rate': rate,
              'seller.rateCount': rateCount,
            },
          },
          multi: true,
        },
      ],
    });
    this.logger.log(`✅ Annonces mises à jour pour l'utilisateur ${userId}`);
  }

  // Type guard pour sécuriser le contenu
  private isUserUpdatedEvent(payload: unknown): payload is UserUpdatedEvent {
    return (
      typeof payload === 'object' &&
      payload !== null &&
      typeof (payload as Record<string, unknown>).userId === 'number' &&
      typeof (payload as Record<string, unknown>).username === 'string' &&
      typeof (payload as Record<string, unknown>).email === 'string' &&
      typeof (payload as Record<string, unknown>).rate === 'number' &&
      typeof (payload as Record<string, unknown>).rateCount === 'number'
    );
  }
}
