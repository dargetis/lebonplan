import { Module } from '@nestjs/common';
import { OrderPaymentCompletedConsumer } from './order-payment-completed.consumer';
import { ServicesModule } from '../services/services.module';
import { SharedModule } from '../modules/shared.module';

@Module({
  imports: [ServicesModule, SharedModule],
  providers: [OrderPaymentCompletedConsumer],
  exports: [OrderPaymentCompletedConsumer],
})
export class ConsumersModule { }