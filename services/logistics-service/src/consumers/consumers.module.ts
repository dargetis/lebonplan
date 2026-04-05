import { Module } from '@nestjs/common';
import { OrderPaymentCompletedConsumer } from './order-payment-completed.consumer';
import { LogisticsRpcController } from './rpc.controller';
import { ServicesModule } from '../services/services.module';
import { SharedModule } from '../modules/shared.module';
import { RepositoriesModule } from '../repositories/repositories.module';

@Module({
  imports: [ServicesModule, SharedModule, RepositoriesModule],
  providers: [OrderPaymentCompletedConsumer],
  controllers: [LogisticsRpcController, OrderPaymentCompletedConsumer],
  exports: [OrderPaymentCompletedConsumer],
})
export class ConsumersModule { }
