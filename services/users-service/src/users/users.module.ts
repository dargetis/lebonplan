import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { UsersRpcController } from './users-rpc.controller';
import { DashboardController } from './dashboard.controller';
import { PrismaService } from 'src/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { OutboxProcessor } from './outbox.processor';
import { ScheduleModule } from '@nestjs/schedule';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    AuthModule,
  ],
  providers: [UsersService, PrismaService, JwtService, OutboxProcessor],
  controllers: [UsersController, UsersRpcController, DashboardController],
})
export class UsersModule { }
