import { Module } from '@nestjs/common';
import { AuthService } from './services/auth.service';
import { AuthController } from './controllers/auth.controller';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/services/users.service';
import { RedisService } from '../redis/redis.service';
import { DataSigner, DataVerifier } from 'dverify';
import { DVerify } from 'dverify';
import { JwtService } from '@nestjs/jwt';
import { KafkaClientModule } from '../common/kafka-client.module';

@Module({
  imports: [
    KafkaClientModule.register('NOTIFICATION_SERVICE', 'notifications-group'),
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
  exports: [AuthService],
})
export class AuthModule {}
