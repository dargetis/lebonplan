import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { DashboardController } from './dashboard.controller';
import { PrismaService } from 'src/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { OutboxProcessor } from './outbox.processor';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    ScheduleModule.forRoot(),
  ],
  providers: [UsersService, PrismaService, JwtService, OutboxProcessor],
  controllers: [UsersController, DashboardController],
})
export class UsersModule { }
