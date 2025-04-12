import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { PrismaService } from './prisma.service';
import { UsersModule } from './users/users.module';
import { ConfigModule } from '@nestjs/config';
import { RolesService } from './roles/roles.service';
import { ConsulModule } from './consul/consul.module';
import { RedisModule } from './redis/redis.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    AuthModule,
    UsersModule,
    ConsulModule,
    RedisModule,
  ],
  controllers: [AppController],
  providers: [AppService, PrismaService, RolesService],
})
export class AppModule {}
