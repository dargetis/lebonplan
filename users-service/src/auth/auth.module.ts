import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './jwt.strategy';
import { PrismaService } from '../prisma.service';
import { ConfigService } from '@nestjs/config';

import * as fs from 'fs';
import { UsersService } from 'src/users/users.service';

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: (config: ConfigService) => {
        const privateKeyPath = config.get<string>('PRIVATE_KEY_PATH');
        const publicKeyPath = config.get<string>('PUBLIC_KEY_PATH');
        const expiresIn = config.get<string>('JWT_EXPIRES_IN') || '1h';

        if (!privateKeyPath) {
          throw new Error('Missing PRIVATE_KEY_PATH in environment variables');
        }
        if (!publicKeyPath) {
          throw new Error('Missing PUBLIC_KEY_PATH in environment variables');
        }

        return {
          privateKey: fs.readFileSync(privateKeyPath, 'utf8'),
          publicKey: fs.readFileSync(publicKeyPath, 'utf8'),
          signOptions: {
            algorithm: 'ES256',
            expiresIn,
          },
        };
      },
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, UsersService, JwtStrategy, PrismaService],
  exports: [AuthService],
})
export class AuthModule { }
