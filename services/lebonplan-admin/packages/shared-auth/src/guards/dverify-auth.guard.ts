import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { DataVerifier } from 'dverify';
import {
  InvalidTokenException,
  KeyNotFoundException,
  KeyExpiredException,
  VerificationFailedException,
  ReplayInProgressException,
} from 'dverify';
import { AuthPayload } from '../interfaces/auth-payload.interface';
import { RequestWithUser } from '../interfaces/request-with-user.interface';

@Injectable()
export class DverifyAuthGuard implements CanActivate {
  private readonly logger = new Logger(DverifyAuthGuard.name);

  constructor(
    private reflector: Reflector,
    @Inject('DATA_VERIFIER') private dataVerifier: DataVerifier // 🔥 INJECTION au lieu de new
  ) { }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const authHeader = request.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token manquant ou invalide');
    }

    const token = authHeader.split(' ')[1];

    try {
      const payload: AuthPayload = await this.dataVerifier.verify(token);

      if (!payload || payload.purpose !== 'auth') {
        throw new UnauthorizedException('Token invalide ou usage non autorisé');
      }

      request.user = payload;
      return true;
    } catch (error: unknown) {
      const e = error as Error;
      this.logger.warn(
        `[DverifyAuthGuard] Token error: ${e.name} - ${e.message}`,
      );

      if (
        error instanceof InvalidTokenException ||
        error instanceof KeyNotFoundException ||
        error instanceof KeyExpiredException ||
        error instanceof VerificationFailedException
      ) {
        throw new UnauthorizedException('Token invalide ou expiré');
      }

      if (error instanceof ReplayInProgressException) {
        throw new ForbiddenException(
          'Vérification en cours. Veuillez réessayer.',
        );
      }

      throw new UnauthorizedException('Échec de la vérification du token');
    }
  }
}