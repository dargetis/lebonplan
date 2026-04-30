import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';

// Shared middleware
import { CorrelationMiddleware } from '@lebonplan/shared-logging';
import { OptionalDverifyMiddleware } from '@lebonplan/shared-auth';

// Controllers
import { AppController } from './app.controller';

// Modules par domaine métier
import { SharedModule } from './modules/shared.module';
import { CartModule } from './modules/cart.module';
import { NegotiationModule } from './modules/negotiation.module';
import { OrderModule } from './modules/order.module';
import { EscrowModule } from './modules/escrow.module';
import { DisputeModule } from './modules/dispute.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    // Modules organisés par domaine métier
    SharedModule,     // Services partagés (DB, Auth, Kafka, Repositories)
    CartModule,       // Domaine Cart (Add, Remove, Get cart)
    NegotiationModule, // Domaine Negotiations + Messages + Coupons
    EscrowModule,
    DisputeModule,    // Domaine Disputes (Litiges sur les escrows)
    OrderModule       // Domaine Orders (Create from cart, Payment, etc.)
  ],
  controllers: [AppController]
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
