import { CanActivate, ExecutionContext, Injectable, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

@Injectable()
export class RolesGuard implements CanActivate {
    constructor(private reflector: Reflector) { }

    canActivate(context: ExecutionContext): boolean {
        // Récupérer les rôles requis depuis la metadata (voir étape 2)
        const requiredRoles = this.reflector.getAllAndOverride<string[]>('roles', [
            context.getHandler(),
            context.getClass(),
        ]);
        if (!requiredRoles) {
            // S’il n’y a pas de roles spécifiés, on autorise par défaut
            return true;
        }

        // Récupérer l'utilisateur depuis la requête
        const request = context.switchToHttp().getRequest();
        const user = request.user; // user injecté par le JwtAuthGuard

        if (!user) {
            throw new ForbiddenException('Non authentifié ou user inexistant');
        }

        // Vérifier si l’utilisateur a un rôle qui est dans requiredRoles
        const userRoles = user.roles ? user.roles.map(role => role.roleName) : [];
        const hasRole = requiredRoles.some((role) => userRoles.includes(role));
        if (!hasRole) {
            throw new ForbiddenException('Accès interdit : rôle insuffisant');
        }

        return true;
    }
}
