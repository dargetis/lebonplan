# @lebonplan/shared-auth

Package d'authentification partagé pour les applications NestJS, basé sur Veridot.

## Installation

```bash
pnpm add @lebonplan/shared-auth
```

## Configuration

### Variables d'environnement

```bash
KAFKA_GROUP_ID=your-service-group
REDIS_HOST=redis
REDIS_PORT=6379

VDOT_KAFKA_BOOTSTRAP_SERVERS=localhost:9092
VDOT_TOKEN_VERIFIER_TOPIC=public_keys_topic
VDOT_EMBEDDED_DATABASE_PATH=./veridot-keys
VDOT_ISSUER=users-service
VDOT_AUDIENCE=lebonplan-backend
```

### Setup global

```typescript
import { Module, MiddlewareConsumer } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import {
  AUTH_VERIFIER_TOKEN,
  AuthGuard,
  OptionalAuthMiddleware,
  RolesGuard,
  createAuthVerifierProviders,
} from '@lebonplan/shared-auth';

@Module({
  providers: [
    {
      provide: APP_GUARD,
      useClass: AuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    ...createAuthVerifierProviders({
      serviceName: 'payments-service',
    }),
  ],
  exports: [AUTH_VERIFIER_TOKEN],
})
export class SharedModule {}

export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(OptionalAuthMiddleware).forRoutes('*');
  }
}
```

## Usage

```typescript
import { Controller, Get, Post } from '@nestjs/common';
import { AuthPayload, CurrentUser, Public, Roles } from '@lebonplan/shared-auth';

@Controller('api')
export class ApiController {
  @Get('public')
  @Public()
  getPublicData() {
    return { message: 'Données publiques' };
  }

  @Get('protected')
  getProtectedData(@CurrentUser() user: AuthPayload) {
    return { message: 'Données protégées', user: user.email };
  }

  @Post('admin')
  @Roles('admin', 'moderator')
  adminAction(@CurrentUser() user: AuthPayload) {
    return { message: `Action admin pour ${user.email}` };
  }
}
```

## Interface AuthPayload

```typescript
interface AuthPayload {
  sub?: string;
  id: number;
  username?: string | null;
  email: string;
  roles: string[];
  purpose: 'auth';
}
```

## Gestion d'erreur

- `401` pour les tokens absents, invalides ou expirés
- `403` pour les rôles insuffisants
- `503` si l'infrastructure Veridot est indisponible
