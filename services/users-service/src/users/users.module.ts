import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AuthModule } from '../auth/auth.module';
import { PrismaService } from 'src/prisma.service';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { UsersRpcController } from './users-rpc.controller';
import { DashboardController } from './dashboard.controller';
import { OutboxProcessor } from './outbox.processor';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    AuthModule,
  ],
  providers: [UsersService, PrismaService, OutboxProcessor],
  controllers: [UsersController, UsersRpcController, DashboardController],
})
export class UsersModule {}
