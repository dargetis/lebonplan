import { Module } from '@nestjs/common';
import { AUTH_VERIFIER_TOKEN } from '@lebonplan/shared-auth';
import { Veridot } from '@veridot/core';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/users.service';
import { RedisService } from '../redis/redis.service';
import { KafkaModule } from '@lebonplan/shared-kafka';
import { GoogleIdTokenVerifierService } from './google-id-token-verifier.service';
import { UsersVeridotRuntime } from './veridot.runtime';

@Module({
  imports: [
    KafkaModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    GoogleIdTokenVerifierService,
    UsersService,
    PrismaService,
    RedisService,
    {
      provide: UsersVeridotRuntime,
      useFactory: async (redisService: RedisService) =>
        UsersVeridotRuntime.create(redisService),
      inject: [RedisService],
    },
    {
      provide: Veridot,
      useFactory: (runtime: UsersVeridotRuntime) => runtime.veridot,
      inject: [UsersVeridotRuntime],
    },
    {
      provide: AUTH_VERIFIER_TOKEN,
      useExisting: Veridot,
    },
  ],
  exports: [AuthService, Veridot, AUTH_VERIFIER_TOKEN, UsersVeridotRuntime],
})
export class AuthModule { }
