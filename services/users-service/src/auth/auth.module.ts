import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/users.service';
import { RedisService } from '../redis/redis.service';
import { DataSigner, DataVerifier } from 'dverify';
import { DVerify } from 'dverify';
import { JwtService } from '@nestjs/jwt';
import { KafkaModule } from '@lebonplan/shared-kafka';

@Module({
  imports: [
    KafkaModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    UsersService,
    PrismaService,
    RedisService,
    JwtService,
    {
      provide: 'DATA_SIGNER',
      useClass: DataSigner,
    },
    {
      provide: 'DATA_VERIFIER',
      useClass: DataVerifier,
    },
    {
      provide: 'DVERIFIER',
      useClass: DVerify,
    },
  ],
  exports: [AuthService, 'DATA_VERIFIER'],
})
export class AuthModule { }
