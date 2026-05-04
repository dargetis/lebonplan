import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { VeridotError, VeridotErrorCode, VeridotVerifier } from '@veridot/core';
import { AUTH_VERIFIER_TOKEN } from '../constants';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { RequestWithUser } from '../interfaces/request-with-user.interface';
import { toAuthPayload } from '../utils/auth-payload.util';

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly logger = new Logger(AuthGuard.name);

  public constructor(
    private readonly reflector: Reflector,
    @Inject(AUTH_VERIFIER_TOKEN)
    private readonly verifier: VeridotVerifier,
  ) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const authHeader = request.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token manquant ou invalide');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new UnauthorizedException('Token manquant ou invalide');
    }

    try {
      const raw = await this.verifier.verify(token);
      const payload = toAuthPayload(raw);

      if (!payload) {
        throw new UnauthorizedException('Token invalide ou usage non autorisé');
      }

      request.user = payload;
      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      if (VeridotError.is(error)) {
        this.logger.warn(
          `[AuthGuard] Token error: ${error.code} - ${error.message}`,
        );

        switch (error.code) {
          case VeridotErrorCode.TOKEN_EXPIRED:
          case VeridotErrorCode.TOKEN_REVOKED:
          case VeridotErrorCode.TOKEN_SIGNATURE_INVALID:
          case VeridotErrorCode.TOKEN_MALFORMED:
          case VeridotErrorCode.TOKEN_KID_MISSING:
          case VeridotErrorCode.TOKEN_KEY_NOT_FOUND:
          case VeridotErrorCode.TOKEN_ALG_REJECTED:
          case VeridotErrorCode.TOKEN_CLAIM_INVALID:
            throw new UnauthorizedException('Token invalide ou expiré');
          case VeridotErrorCode.BROKER_TRANSPORT:
          case VeridotErrorCode.BROKER_EXTRACTION:
          case VeridotErrorCode.STORE_UNAVAILABLE:
          case VeridotErrorCode.SHUTDOWN:
            throw new ServiceUnavailableException(
              'Service d’authentification temporairement indisponible',
            );
          default:
            throw new ForbiddenException('Échec de la vérification du token');
        }
      }

      this.logger.warn(
        `[AuthGuard] Unexpected token error: ${(error as Error).message}`,
      );
      throw new UnauthorizedException('Échec de la vérification du token');
    }
  }
}
