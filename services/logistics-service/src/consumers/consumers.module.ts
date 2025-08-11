import { Module } from '@nestjs/common';
import { PaymentConfirmedConsumer } from './payment-confirmed.consumer';
import { ServicesModule } from '../services/services.module';

@Module({
  imports: [ServicesModule],
  providers: [PaymentConfirmedConsumer],
  exports: [PaymentConfirmedConsumer],
})
export class ConsumersModule {}