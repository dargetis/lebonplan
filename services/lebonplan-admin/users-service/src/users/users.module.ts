import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { PrismaService } from 'src/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { KafkaClientModule } from '../common/kafka-client.module';

@Module({
  imports: [
    KafkaClientModule.register('NOTIFICATION_SERVICE', 'notifications-group'),
  ],
  providers: [UsersService, PrismaService, JwtService],
  controllers: [UsersController],
})
export class UsersModule {}
