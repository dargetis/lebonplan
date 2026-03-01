// src/common/middleware/optional-dverify.middleware.ts

import { Injectable, NestMiddleware, Logger, Inject } from '@nestjs/common';
import { Response, NextFunction } from 'express';
import { DataVerifier, KeyExpiredException } from 'dverify';
import { AuthPayload } from '../interfaces/auth-payload.interface';
import { RequestWithUser } from '../interfaces/request-with-user.interface';

@Injectable()
export class OptionalDverifyMiddleware implements NestMiddleware {
  private readonly logger = new Logger(OptionalDverifyMiddleware.name);

  constructor(
    @Inject('DATA_VERIFIER') private readonly verifier: DataVerifier,
  ) {}

  async use(req: RequestWithUser, res: Response, next: NextFunction) {
    const authHeader = req.headers['authorization'];
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];

      try {
        const payload: AuthPayload = await this.verifier.verify(token);

        if (payload?.purpose === 'auth') {
          req.user = payload;
        }
      } catch (err: unknown) {
        if (err instanceof KeyExpiredException) {
          this.logger.debug('Token expiré, accès anonyme');
        }
      }
    }
    next();
  }
}
