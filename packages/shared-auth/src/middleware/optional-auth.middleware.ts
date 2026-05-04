import { Inject, Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { VeridotVerifier } from '@veridot/core';
import { NextFunction, Response } from 'express';
import { AUTH_VERIFIER_TOKEN } from '../constants';
import { RequestWithUser } from '../interfaces/request-with-user.interface';
import { toAuthPayload } from '../utils/auth-payload.util';

@Injectable()
export class OptionalAuthMiddleware implements NestMiddleware {
  private readonly logger = new Logger(OptionalAuthMiddleware.name);

  public constructor(
    @Inject(AUTH_VERIFIER_TOKEN)
    private readonly verifier: VeridotVerifier,
  ) {}

  public async use(
    req: RequestWithUser,
    _res: Response,
    next: NextFunction,
  ): Promise<void> {
    const authHeader = req.headers['authorization'];
    if (!authHeader?.startsWith('Bearer ')) {
      next();
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      next();
      return;
    }

    try {
      const raw = await this.verifier.verify(token);
      const payload = toAuthPayload(raw);
      if (payload) {
        req.user = payload;
      }
    } catch (error) {
      this.logger.debug(
        `Optional auth fallback to anonymous: ${(error as Error).message}`,
      );
    }

    next();
  }
}
