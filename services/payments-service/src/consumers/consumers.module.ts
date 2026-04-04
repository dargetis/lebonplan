import { Module } from '@nestjs/common';
import { ServicesModule } from '../application/services/services.module';
import { PaymentsRpcController } from './rpc.controller';

@Module({
  imports: [ServicesModule],
  controllers: [PaymentsRpcController],
})
export class ConsumersModule {}
