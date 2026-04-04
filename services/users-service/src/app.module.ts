import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { PrismaService } from './prisma.service';
import { UsersModule } from './users/users.module';
import { ConfigModule } from '@nestjs/config';
import { RolesModule } from './roles/roles.module';
import { RedisModule } from './redis/redis.module';
import { ConsulService } from './consul/consul.service';
import { ReviewsModule } from './reviews/reviews.module';
import { KafkaModule } from '@lebonplan/shared-kafka';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    KafkaModule.forClients({
      config: {
        clientId: 'users-service',
        brokers: [process.env.KAFKA_BROKER || '127.0.0.1:9092'],
        groupId: process.env.KAFKA_GROUP || 'users-consumer'
      },
      clients: [{ name: 'KAFKA_DEFAULT_CLIENT', suffix: 'default' }]
    }),
    AuthModule,
    UsersModule,
    RolesModule,
    RedisModule,
    ReviewsModule,
  ],
  controllers: [AppController],
  providers: [AppService, PrismaService, ConsulService],
})
export class AppModule { }
