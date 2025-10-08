import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { PrismaService } from '../prisma.service';
import { KafkaProducerService, KAFKA_EVENTS, KafkaEventType } from '@lebonplan/shared-kafka';

@Injectable()
export class OutboxProcessor {
  private readonly logger = new Logger(OutboxProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly kafkaProducer: KafkaProducerService,
  ) { }

  onModuleInit() {
    this.logger.log('🟢 OutboxProcessor démarré');
  }

  @Interval(1000)
  async processOutbox() {
    const events = await this.prisma.outboxEvent.findMany({
      where: { emitted: false },
      take: 50,
    });

    if (events.length === 0) return;

    for (const event of events) {
      try {
        // Vérifier que le payload existe
        if (!event.payload) {
          this.logger.warn(`Event ${event.id} has no payload, skipping`);
          continue;
        }

        // Mapping des événements vers les constantes standardisées
        let eventType: KafkaEventType;
        switch (event.type) {
          case 'USER_REGISTERED':
            eventType = KAFKA_EVENTS['users-service'].USER_REGISTERED as KafkaEventType;
            break;
          case 'USER_VERIFIED':
            eventType = KAFKA_EVENTS['users-service'].USER_VERIFIED as KafkaEventType;
            break;
          case 'USER_UPDATED':
            eventType = KAFKA_EVENTS['users-service'].USER_UPDATED as KafkaEventType;
            break;
          default:
            this.logger.warn(`Event type ${event.type} not recognized, skipping`);
            continue;
        }

        // Type guard pour s'assurer que le payload est un objet
        const payload = event.payload as any;
        if (typeof payload !== 'object' || payload === null) {
          this.logger.warn(`Event ${event.id} has invalid payload type, skipping`);
          continue;
        }

        // Construire le payload selon le type d'événement
        let kafkaPayload: any;
        if (event.type === 'USER_UPDATED') {
          kafkaPayload = {
            userId: payload.userId,
            username: payload.username,
            email: payload.email,
            profilePicture: payload.profilePicture,
            rate: payload.rate,
            rateCount: payload.rateCount,
            occurredAt: payload.occurredAt
          };
        } else {
          // Pour USER_REGISTERED et USER_VERIFIED
          kafkaPayload = {
            userId: payload.userId,
            email: payload.email,
            role: payload.role,
            registeredAt: payload.createdAt || payload.registeredAt
          };
        }

        await this.kafkaProducer.emit(eventType, kafkaPayload, `${event.aggregate}-${event.id}`);

        await this.prisma.outboxEvent.update({
          where: { id: event.id },
          data: { emitted: true },
        });

        this.logger.log(`✅ Event ${event.type} (#${event.id}) publié.`);
      } catch (err) {
        this.logger.error(`❌ Échec publication event #${event.id}`, err);
      }
    }
  }
}
