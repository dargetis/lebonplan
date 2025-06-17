# @lebonplan/shared-auth

Package d'authentification partagé pour les applications NestJS avec intégration DVerify.

## Installation

```bash
pnpm add @lebonplan/shared-auth
```

## Configuration

### 1. Variables d'environnement

```bash
# Kafka (requis pour DVerify)
KAFKA_BOOTSTRAP_SERVERS=localhost:9092
KAFKA_GROUP_ID=your-service-group
KAFKA_CLIENT_ID=your-service-client

# DVerify
DVERIFY_TOKEN_DURATION=3600
DVERIFY_VERIFICATION_TIMEOUT=5000
```

### 2. Setup global dans votre app

```typescript
import { Module, MiddlewareConsumer } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import {
  DverifyAuthGuard,
  RolesGuard,
  OptionalDverifyMiddleware
} from '@lebonplan/shared-auth';

@Module({
  providers: [
    {
      provide: APP_GUARD,
      useClass: DverifyAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(OptionalDverifyMiddleware)
      .forRoutes('*');
  }
}
```

## Usage

### Endpoints protégés

```typescript
import { Controller, Get, Post } from '@nestjs/common';
import { CurrentUser, Public, Roles, AuthPayload } from '@lebonplan/shared-auth';

@Controller('api')
export class ApiController {
  
  // Endpoint public
  @Get('public')
  @Public()
  getPublicData() {
    return { message: 'Données publiques' };
  }

  // Endpoint protégé
  @Get('protected')
  getProtectedData(@CurrentUser() user: AuthPayload) {
    return { 
      message: 'Données protégées',
      user: user.email 
    };
  }

  // Endpoint avec rôles
  @Post('admin')
  @Roles('admin', 'moderator')
  adminAction(@CurrentUser() user: AuthPayload) {
    return { message: 'Action admin' };
  }
}
```

### Authentification optionnelle

```typescript
@Get('content')
@Public()
getContent(@CurrentUser() user?: AuthPayload) {
  if (user) {
    return { content: 'Contenu personnalisé', user: user.email };
  }
  return { content: 'Contenu public' };
}
```

## Décorators disponibles

- `@CurrentUser()` - Récupère l'utilisateur connecté
- `@Public()` - Marque un endpoint comme public
- `@Roles('admin', 'user')` - Restreint l'accès aux rôles spécifiés

## Interface AuthPayload

```typescript
interface AuthPayload {
  id: number;
  username: string;
  email: string;
  roles: string[];
  purpose: 'auth';
}
```

## Gestion d'erreur

- **401** - Token manquant/invalide
- **403** - Rôle insuffisant ou vérification en cours

## Infrastructure requise

DVerify nécessite Kafka. Pour le dev local :

```yaml
# docker-compose.yml
version: '3.8'
services:
  zookeeper:
    image: confluentinc/cp-zookeeper:latest
    environment:
      ZOOKEEPER_CLIENT_PORT: 2181

  kafka:
    image: confluentinc/cp-kafka:latest
    depends_on:
      - zookeeper
    ports:
      - "9092:9092"
    environment:
      KAFKA_BROKER_ID: 1
      KAFKA_ZOOKEEPER_CONNECT: zookeeper:2181
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://localhost:9092
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1
```

C'est tout ! Le package gère automatiquement la vérification des tokens via DVerify.