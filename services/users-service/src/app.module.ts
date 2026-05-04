import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { AuthGuard, RolesGuard } from '@lebonplan/shared-auth';
import { KafkaModule } from '@lebonplan/shared-kafka';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { PrismaService } from './prisma.service';
import { UsersModule } from './users/users.module';
import { RolesModule } from './roles/roles.module';
import { RedisModule } from './redis/redis.module';
import { ConsulService } from './consul/consul.service';
import { ReviewsModule } from './reviews/reviews.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    KafkaModule.forClients({
      config: {
        clientId: 'users-service',
        brokers: [process.env.KAFKA_BROKER || '127.0.0.1:9092'],
        groupId: process.env.KAFKA_GROUP || 'users-consumer',
      },
      clients: [{ name: 'KAFKA_DEFAULT_CLIENT', suffix: 'default' }],
    }),
    AuthModule,
    UsersModule,
    RolesModule,
    RedisModule,
    ReviewsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    PrismaService,
    ConsulService,
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
