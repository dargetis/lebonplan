import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { RequestWithUser } from '../interfaces/request-with-user.interface';

@Injectable()
export class RolesGuard implements CanActivate {
  private readonly logger = new Logger(RolesGuard.name);

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Une route marquée @Public() doit court-circuiter le check des rôles,
    // même si la classe expose @Roles(...) par défaut.
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const requiredRoles = this.reflector.getAllAndOverride<string[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);

    // Aucune restriction de rôle → accès libre
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Utilisateur non authentifié');
    }

    if (!Array.isArray(user.roles) || user.roles.length === 0) {
      this.logger.warn(`Aucun rôle trouvé pour l'utilisateur : ${user.email}`);
      throw new ForbiddenException('Aucun rôle attribué à cet utilisateur');
    }

    const hasRequiredRole = requiredRoles.some((role) =>
      user.roles.includes(role),
    );

    if (!hasRequiredRole) {
      this.logger.warn(
        `Accès refusé à ${user.email} - Rôles requis : ${requiredRoles.join(
          ', ',
        )} - Rôles actuels : ${user.roles.join(', ')}`,
      );
      throw new ForbiddenException('Accès interdit : rôle requis non trouvé');
    }

    return true;
  }
}
