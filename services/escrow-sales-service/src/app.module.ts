import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';

// Shared middleware
import { CorrelationMiddleware } from '@lebonplan/shared-logging';
import { OptionalDverifyMiddleware } from '@lebonplan/shared-auth';

// Modules par domaine métier
import { SharedModule } from './modules/shared.module';
import { CartModule } from './modules/cart.module';
import { NegotiationModule } from './modules/negotiation.module';
import { OrderModule } from './modules/order.module';
import { PaymentEventHandler } from './infrastructure/event-handlers/payment.event-handler';
import { EscrowModule } from './modules/escrow.module';

@Module({
  imports: [
    // Modules organisés par domaine métier
    SharedModule,     // Services partagés (DB, Auth, Kafka, Repositories)
    CartModule,       // Domaine Cart (Add, Remove, Get cart)
    NegotiationModule, // Domaine Negotiations + Messages + Coupons
    EscrowModule,
    OrderModule       // Domaine Orders (Create from cart, Payment, etc.)
  ]
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Appliquer les middlewares d'authentification
    consumer
      .apply(CorrelationMiddleware)
      .forRoutes('*');

    consumer
      .apply(OptionalDverifyMiddleware)
      .forRoutes('*');
  }
}