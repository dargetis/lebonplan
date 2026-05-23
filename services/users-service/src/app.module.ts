import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { AuthGuard, RolesGuard } from '@lebonplan/shared-auth';
import { KafkaModule } from '@lebonplan/shared-kafka';
import { StorageModule } from '@lebonplan/shared-storage';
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
    StorageModule.forDisks({
      disks: [
        {
          name: process.env.USERS_MEDIA_DISK_NAME || 'media',
          driver: 's3',
          bucket: process.env.MINIO_BUCKET_USERS || 'users',
          visibility: 'public',
          endpoint: process.env.MINIO_ENDPOINT || '127.0.0.1',
          port: Number(process.env.MINIO_PORT) || 9000,
          useSSL: (process.env.MINIO_USE_SSL || 'false') === 'true',
          accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
          secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin123',
          publicBaseUrl: process.env.MINIO_PUBLIC_URL
            ? `${process.env.MINIO_PUBLIC_URL.replace(/\/+$/, '')}/${process.env.MINIO_BUCKET_USERS || 'users'}`
            : `${(process.env.MINIO_USE_SSL || 'false') === 'true' ? 'https' : 'http'}://${process.env.MINIO_ENDPOINT || '127.0.0.1'}:${Number(process.env.MINIO_PORT) || 9000}/${process.env.MINIO_BUCKET_USERS || 'users'}`,
          autoCreateBucket: true,
        },
      ],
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
