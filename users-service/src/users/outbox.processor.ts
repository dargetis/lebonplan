import { Injectable, Inject, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { PrismaService } from '../prisma.service';
import { ClientKafka } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class OutboxProcessor {
  private readonly logger = new Logger(OutboxProcessor.name);

  constructor(
    private readonly prisma: PrismaService,

    @Inject('USER_EVENTS_PRODUCER')
    private readonly kafkaClient: ClientKafka,
  ) {}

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
        await firstValueFrom(
          this.kafkaClient.emit('USER_EVENTS', {
            key: `${event.aggregate}-${event.id}`,
            value: event.payload,
            headers: {
              eventType: event.type,
            },
          }),
        );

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
