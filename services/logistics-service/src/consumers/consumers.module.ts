import { Module } from '@nestjs/common';
import { OrderPaymentCompletedConsumer } from './order-payment-completed.consumer';
import { ServicesModule } from '../services/services.module';

@Module({
  imports: [ServicesModule],
  providers: [OrderPaymentCompletedConsumer],
  exports: [OrderPaymentCompletedConsumer],
})
export class ConsumersModule {}