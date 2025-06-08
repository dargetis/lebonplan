import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { PrismaService } from './prisma.service';
import { UsersModule } from './users/users.module';
import { ConfigModule } from '@nestjs/config';
import { RolesService } from './roles/roles.service';
import { RedisModule } from './redis/redis.module';
import { ConsulService } from './consul/consul.service';
import { ReviewsModule } from './reviews/reviews.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    AuthModule,
    UsersModule,
    RedisModule,
    ReviewsModule,
  ],
  controllers: [AppController],
  providers: [AppService, PrismaService, RolesService, ConsulService],
})
export class AppModule {}
