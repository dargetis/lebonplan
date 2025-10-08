# System Architecture - LeBonPlan E-commerce Platform

## 📋 Overview

**LeBonPlan** is a production-ready e-commerce marketplace platform for Cameroon, built with a microservices architecture using NestJS and Clean Architecture principles. The platform enables users to post classified ads, negotiate deals, and conduct secure transactions through an escrow system.

This document consolidates the complete system architecture, design decisions, and development patterns validated through production implementation.

## 🏗️ System Architecture

### Business Context
- **Target Market**: Cameroon e-commerce marketplace
- **Core Functions**: Classified ads, price negotiations, secure transactions
- **Architecture**: Microservices with hybrid communication (Kafka + HTTP/gRPC)
- **Quality Level**: Production-ready with full observability

### Technology Stack

#### Core Technologies
- **Framework**: NestJS with TypeScript
- **Architecture**: Clean Architecture + Domain-Driven Design (DDD)
- **Build System**: Turborepo with PNPM workspaces
- **Testing**: Jest with comprehensive coverage
- **Documentation**: Swagger/OpenAPI

#### Databases
- **PostgreSQL**: User management, notifications, financial transactions
- **MongoDB**: Announcements, content management, search optimization
- **SQLite**: Development environment for escrow-sales-service
- **Redis**: Caching and session management
- **Elasticsearch**: Full-text search and analytics

#### Communication & Messaging
- **Apache Kafka**: Asynchronous events, notifications, analytics
- **HTTP/gRPC**: Synchronous data requests, validation, critical operations
- **TCP**: Future high-performance communication (planned)

#### Infrastructure
- **Service Discovery**: HashiCorp Consul
- **Storage**: MinIO (S3-compatible object storage)
- **Monitoring**: Winston structured logging with correlation IDs
- **Containerization**: Docker with production-ready compose configurations

## 🏛️ Microservices Architecture

### Monorepo Structure
```
/
├── services/                    # Microservices (domain-plural-service pattern)
│   ├── api-gateway/            # Entry point with service discovery
│   ├── announcements-service/  # MongoDB - Product listings, categories
│   ├── escrow-sales-service/   # PostgreSQL - Negotiations, cart, orders
│   ├── logistics-service/      # Shipping and delivery management
│   ├── notifications-service/  # PostgreSQL - Email/SMS notifications
│   ├── payments-service/       # Payment processing integration
│   └── users-service/          # PostgreSQL - User management, auth
└── packages/                   # Shared modules
    ├── shared-auth/           # DVerify authentication, guards
    ├── shared-kafka/          # Kafka producer/consumer utilities
    └── shared-logging/        # Winston structured logging
```

### Service Responsibilities

#### API Gateway
- **Role**: Unified entry point with service discovery
- **Technology**: Consul for service registration/discovery
- **Responsibilities**: Request routing, rate limiting, authentication
- **Communication**: HTTP/gRPC to all services

#### Users Service
- **Database**: PostgreSQL
- **Authentication**: DVerify integration (not standard JWT)
- **Responsibilities**: User management, profiles, role-based access control
- **Events**: User registration, profile updates, authentication events

#### Announcements Service  
- **Database**: MongoDB with Elasticsearch integration
- **Responsibilities**: Product listings, categories, search optimization
- **Search**: Full-text search with faceted navigation
- **Events**: Announcement creation, updates, search analytics

#### Escrow Sales Service (Reference Implementation)
- **Database**: PostgreSQL (SQLite in development)
- **Architecture**: Clean Architecture + DDD (most advanced implementation)
- **Responsibilities**: 
  - Price negotiations and messaging
  - Shopping cart management
  - Order processing and fulfillment
  - Financial escrow management
- **Events**: Negotiation workflow, order lifecycle, payment processing

#### Notifications Service
- **Database**: PostgreSQL
- **Channels**: Email, SMS, push notifications
- **Responsibilities**: Multi-channel notification delivery
- **Events**: Consumes events from all services for notifications

#### Payments Service
- **Integration**: Payment gateways (implementation in progress)
- **Responsibilities**: Payment processing, transaction management
- **Events**: Payment initiation, completion, failure handling

#### Logistics Service
- **Responsibilities**: Shipping management, delivery tracking
- **Integration**: Shipping providers, tracking APIs
- **Events**: Package creation, status updates, delivery confirmation

## 🎯 Clean Architecture Implementation

### Architectural Layers

#### Domain Layer (Business Logic Core)
```
src/domain/
├── entities/           # Business entities with rules
├── value-objects/      # Immutable value objects
├── enums/             # Business constants and types
└── errors/            # Domain-specific exceptions
```

**Principles**:
- Pure business logic without external dependencies
- Entities contain business rules and validation
- Value objects ensure data integrity
- Domain errors express business rule violations

#### Application Layer (Use Cases Orchestration)
```
src/application/
├── use-cases/
│   ├── commands/      # Write operations (Create, Update, Delete)
│   └── queries/       # Read operations (Get, List, Search)
├── ports/            # Interfaces for external dependencies
└── common/           # Result pattern, injection tokens
```

**Patterns**:
- **One class per use case** with single `execute()` method
- **Result<T> pattern** for functional error handling
- **Command/Query separation** (CQRS pattern)
- **Dependency injection** via abstract interfaces

#### Infrastructure Layer (Technical Details)
```
src/infrastructure/
├── controllers/       # NestJS controllers with Swagger
├── repositories/      # Concrete implementations (Prisma, MongoDB)
├── services/         # External service integrations
└── dto/             # Request/Response DTOs with validation
```

**Responsibilities**:
- HTTP/gRPC endpoint implementations
- Database access layer
- External service integrations
- Data transformation and validation

### Core Patterns

#### Use Cases Pattern
```typescript
@Injectable()
export class CreateEntityUseCase {
  constructor(
    @Inject(ENTITY_REPOSITORY) private readonly repository: EntityRepository,
    @Inject(EXTERNAL_SERVICE) private readonly externalService: ExternalService,
    private readonly kafkaProducer: KafkaProducerService,
    private readonly logger: LoggerService
  ) {}

  async execute(command: CreateEntityCommand, requestLogger?: LoggerService): Promise<Result<CreateEntityResponse>> {
    const logger = requestLogger || this.logger;
    const startTime = Date.now();

    logger.logUseCaseStart('CreateEntityUseCase', {
      entityId: command.entityId,
      businessContext: command.businessData
    });

    try {
      // 1. External validation (synchronous HTTP/gRPC)
      const validation = await this.externalService.validateEntity(command.entityId);
      if (!validation.isValid) {
        return Result.failure(validation.error);
      }

      // 2. Business rules validation (Domain layer)
      const entity = Entity.create(command.toEntityData());
      
      // 3. Persistence (Infrastructure layer)
      const savedEntity = await this.repository.save(entity);
      
      // 4. Asynchronous events (Kafka)
      await this.kafkaProducer.sendEntityCreated({
        entityId: savedEntity.id,
        entityType: savedEntity.type,
        businessData: savedEntity.relevantData
      }, logger.getCorrelationId());

      // 5. Success logging and metrics
      const duration = Date.now() - startTime;
      logger.logUseCaseEnd('CreateEntityUseCase', true, duration, {
        entityId: savedEntity.id
      });

      return Result.success({
        entityId: savedEntity.id,
        message: 'Entity created successfully'
      });

    } catch (error) {
      const duration = Date.now() - startTime;
      logger.logUseCaseEnd('CreateEntityUseCase', false, duration);
      
      if (error instanceof DomainError) {
        logger.warn(`Domain error: ${error.message}`, {
          errorType: error.constructor.name,
          entityId: command.entityId
        });
        return Result.failure(error.message);
      }
      
      logger.error('Unexpected error', error as Error);
      return Result.failure('An unexpected error occurred');
    }
  }
}
```

#### Result Pattern for Error Handling
```typescript
export class Result<T> {
  private constructor(
    private readonly _isSuccess: boolean,
    private readonly _value?: T,
    private readonly _error?: string
  ) {}

  static success<T>(value: T): Result<T> {
    return new Result(true, value);
  }

  static failure<T>(error: string): Result<T> {
    return new Result(false, undefined, error);
  }

  get isSuccess(): boolean { return this._isSuccess; }
  get isFailure(): boolean { return !this._isSuccess; }
  get value(): T { return this._value!; }
  get error(): string { return this._error!; }
}
```

#### Domain Entities with Business Rules
```typescript
export class BusinessEntity {
  constructor(
    public readonly id: string,
    public readonly businessProperty: string,
    public readonly businessValue: number,
    public readonly createdAt: Date = new Date()
  ) {
    this.validateBusinessRules();
  }

  private validateBusinessRules(): void {
    if (this.businessValue <= 0) {
      throw new DomainError('Business value must be positive');
    }
    if (!this.isValidBusinessState()) {
      throw new DomainError('Invalid business state');
    }
  }

  // Business logic methods
  get computedBusinessMetric(): number {
    return this.businessValue * this.getBusinessMultiplier();
  }

  public performBusinessOperation(): void {
    // Complex business rules implementation
  }

  // Factory methods
  static create(data: CreateEntityData): BusinessEntity {
    return new BusinessEntity(
      generateId(),
      data.businessProperty,
      data.businessValue
    );
  }
}
```

## 🔄 Communication Architecture

### Hybrid Communication Strategy

#### Kafka for Asynchronous Events
**Use Cases**: Notifications, analytics, decoupling, eventual consistency
**Pattern**: Fire-and-forget messaging

```typescript
// Event definitions
export const KAFKA_EVENTS = {
  // Negotiation domain
  NEGOTIATION_STARTED: 'negotiation.started',
  NEGOTIATION_MESSAGE_SENT: 'negotiation.message.sent',
  NEGOTIATION_ACCEPTED: 'negotiation.accepted',
  NEGOTIATION_REJECTED: 'negotiation.rejected',
  
  // Shopping domain
  COUPON_GENERATED: 'coupon.generated',
  COUPON_USED: 'coupon.used',
  CART_ITEM_ADDED: 'cart.item.added',
  ORDER_CREATED: 'order.created',
  
  // Financial domain
  ESCROW_FUNDS_LOCKED: 'escrow.funds.locked',
  ESCROW_FUNDS_RELEASED: 'escrow.funds.released',
  PAYMENT_COMPLETED: 'payment.completed',
  
  // Cross-domain events
  USER_REGISTERED: 'user.registered',
  PACKAGE_DELIVERED: 'logistics.package.delivered',
  NOTIFICATION_SEND: 'notification.send'
} as const;

// Producer usage
await kafkaProducer.sendNegotiationStarted({
  negotiationId: negotiation.id,
  buyerId: negotiation.buyerId,
  sellerId: negotiation.sellerId,
  announceId: negotiation.announceId
}, logger.getCorrelationId());

// Consumer usage
@EventPattern(KAFKA_EVENTS.NEGOTIATION_STARTED)
async handleNegotiationStarted(@Payload() message: KafkaMessage, @Ctx() context: KafkaContext) {
  this.logger.setCorrelationId(message.correlationId);
  await this.processNegotiationStarted(message.payload);
}
```

#### HTTP/gRPC for Synchronous Requests
**Use Cases**: Data retrieval, validation, critical operations requiring immediate response
**Pattern**: Request-response with timeout handling

```typescript
// Service client configuration
CommunicationModule.forRoot({
  services: [
    {
      serviceName: 'announcements-service',
      enabled: true,
      fallbackOrder: ['http'], // Start simple, evolve to gRPC
      endpoints: [
        {
          name: 'http',
          enabled: true,
          config: {
            url: process.env.ANNOUNCEMENTS_SERVICE_URL || 'http://localhost:3001',
            timeout: 5000,
            retries: 3
          }
        }
      ]
    }
  ]
});

// Usage in use cases
const announce = await announceClient.getAnnounce(announceId);
const user = await userClient.getUser(userId);
```

#### Communication Anti-Patterns
- **❌ Never use @MessagePattern with Kafka**: Use HTTP/gRPC for request-response
- **❌ Avoid tight coupling**: Services should not directly import each other
- **❌ No synchronous Kafka**: Use Kafka only for fire-and-forget events

## 📦 Shared Packages

### @lebonplan/shared-auth
- **Purpose**: DVerify authentication integration
- **Components**: Authentication guards, decorators, user context
- **Note**: Uses DVerify system, not standard JWT authentication

### @lebonplan/shared-kafka
- **Purpose**: Kafka producer/consumer utilities
- **Features**: Typed events, correlation ID support, retry logic
- **Pattern**: Each service is a Kafka client with proper configuration

### @lebonplan/shared-logging
- **Purpose**: Structured logging with correlation tracking
- **Features**: Winston-based, correlation IDs, ELK stack compatibility
- **Standards**: Consistent logging format across all services

## 🔐 Security Architecture

### Authentication & Authorization
- **System**: DVerify integration (not standard JWT)
- **Pattern**: Guard-based authentication at controller level
- **Roles**: User role-based access control
- **Sessions**: Secure session management

### Data Security
- **Encryption**: Sensitive data encryption at rest
- **Network**: TLS/SSL for all communications
- **Secrets**: Environment-based secret management
- **Audit**: Comprehensive audit logging

## 📊 Data Architecture

### Database Selection Rationale

#### PostgreSQL Services
- **Users Service**: ACID compliance for user data
- **Notifications Service**: Reliable delivery tracking
- **Escrow Sales Service**: Financial transaction integrity

#### MongoDB Services
- **Announcements Service**: Flexible schema for product catalogs
- **Search optimization**: Elasticsearch integration for full-text search

#### SQLite (Development)
- **Escrow Sales Service**: Local development environment
- **Benefits**: Zero-configuration, fast iteration cycles

### Data Consistency Strategy
- **Strong Consistency**: Financial data, user accounts, orders
- **Eventual Consistency**: Notifications, analytics, search indexes
- **Saga Pattern**: Complex distributed transactions (future enhancement)

## 🔧 Development Methodology

### Vertical Development (Mandatory)
**Core Principle**: Implement ONE complete feature end-to-end before starting the next

#### Implementation Order per Feature
```
1. 📋 Database schema (this entity only)
2. 🏗️ Domain entity with business rules
3. 🔌 Repository interface + implementation
4. ⚙️ Use cases (Command + Query) with Result<T>
5. 📝 DTOs with validation
6. 🎯 Controller with Swagger documentation
7. 🧪 Tests (unit → integration → e2e)
8. 🔧 Module configuration
9. ✅ Functional commit ready for deployment
```

#### File Creation Commands
```bash
# From service root (e.g., services/escrow-sales-service/)

# Domain Layer
mkdir -p src/domain/{entities,value-objects,enums,errors}
touch src/domain/entities/entity-name.entity.ts
touch src/domain/errors/entity-specific.error.ts

# Application Layer
mkdir -p src/application/{use-cases/{commands,queries},ports,common}
touch src/application/use-cases/commands/create-entity.{usecase,command}.ts
touch src/application/use-cases/queries/get-entity.{usecase,query}.ts
touch src/application/ports/entity.repository.ts

# Infrastructure Layer
mkdir -p src/infrastructure/{repositories,dto,controllers,services}
touch src/infrastructure/repositories/prisma-entity.repository.ts
touch src/infrastructure/dto/{create,get}-entity.{request,response}.ts
touch src/infrastructure/controllers/entity.controller.ts

# Tests
mkdir -p test/{unit/{domain,application},integration,e2e}
touch test/unit/domain/entity-name.entity.spec.ts
touch test/unit/application/create-entity.usecase.spec.ts
touch test/integration/entity.controller.spec.ts
```

### Quality Standards

#### TypeScript Configuration
```typescript
// tsconfig.json - Non-negotiable strict mode
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,        // No 'any' types allowed
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true
  }
}
```

#### Swagger Documentation
```typescript
// Complete API documentation required
@ApiOperation({ 
  summary: 'Create business entity',
  description: 'Creates entity with full business validation'
})
@ApiResponse({ 
  status: 201, 
  description: 'Entity created successfully',
  type: CreateEntityResponse 
})
@ApiResponse({ 
  status: 400, 
  description: 'Business rule violation',
  schema: {
    example: {
      statusCode: 400,
      message: 'Business rule violated: Entity already exists',
      timestamp: '2024-01-01T00:00:00.000Z'
    }
  }
})
@Post()
async create(@Body() request: CreateEntityRequest): Promise<CreateEntityResponse> {}

// DTOs with comprehensive validation
export class CreateEntityRequest {
  @ApiProperty({ 
    description: 'Unique identifier for the entity',
    example: 'entity_123456789',
    minLength: 5,
    maxLength: 50
  })
  @IsString()
  @IsNotEmpty()
  @Length(5, 50)
  entityId: string;

  @ApiProperty({ 
    description: 'Entity value in cents',
    example: 50000,
    minimum: 1
  })
  @IsNumber()
  @Min(1)
  @Max(999999999)
  value: number;
}
```

#### Structured Logging
```typescript
// Standardized logging pattern for all use cases
const logger = requestLogger || this.logger;
const startTime = Date.now();

logger.logUseCaseStart('CreateEntityUseCase', {
  entityId: command.entityId,
  businessContext: command.businessData
});

try {
  // Business logic implementation
  
  const duration = Date.now() - startTime;
  logger.logUseCaseEnd('CreateEntityUseCase', true, duration, {
    entityId: result.id,
    businessMetric: result.metric
  });
  
} catch (error) {
  const duration = Date.now() - startTime;
  logger.logUseCaseEnd('CreateEntityUseCase', false, duration);
  
  if (error instanceof DomainError) {
    logger.warn(`Domain error: ${error.message}`, {
      errorType: error.constructor.name,
      entityId: command.entityId
    });
  } else {
    logger.error('Unexpected error', error as Error);
  }
}
```

## 🚨 Anti-Patterns and Pitfalls

### Architectural Anti-Patterns
- **❌ Logic in Controllers**: Business rules must stay in Domain layer
- **❌ Horizontal Development**: Implementing all entities before use cases
- **❌ Anemic Domain Models**: Entities without business logic
- **❌ Tight Service Coupling**: Direct imports between services
- **❌ Overloaded Modules**: app.module.ts with 20+ providers

### Code Quality Anti-Patterns
- **❌ 'any' Types**: Defeats TypeScript benefits
- **❌ Exception-based Flow Control**: Use Result<T> pattern instead
- **❌ Missing Documentation**: All endpoints need Swagger docs
- **❌ Unstructured Logging**: Must include correlation IDs
- **❌ Test Coupling to Infrastructure**: Test business logic, not implementation

### Communication Anti-Patterns
- **❌ @MessagePattern + Kafka**: Use HTTP/gRPC for request-response
- **❌ Synchronous Kafka Usage**: Kafka is for fire-and-forget events
- **❌ Missing Correlation IDs**: Breaks distributed tracing

## 📈 Observability and Monitoring

### Logging Strategy
- **Structured Logging**: Winston with JSON format
- **Correlation IDs**: Cross-service request tracking
- **Business Metrics**: Success rates, conversion tracking
- **Performance Metrics**: Use case latency, database query times

### Monitoring Levels
- **Infrastructure**: Service health, resource utilization
- **Application**: Error rates, response times, throughput
- **Business**: User workflows, transaction success rates
- **Security**: Authentication failures, suspicious activities

## 🔄 Evolution and Scalability

### Architecture Evolution Path
1. **Phase 1**: HTTP communication, basic Clean Architecture
2. **Phase 2**: Kafka events, advanced business logic
3. **Phase 3**: gRPC optimization, performance tuning
4. **Phase 4**: TCP high-performance, distributed caching

### Scalability Considerations
- **Horizontal Scaling**: Stateless services with load balancing
- **Database Scaling**: Read replicas, connection pooling
- **Event Streaming**: Kafka partitioning for high throughput
- **Caching Strategy**: Redis for session and data caching

## 📋 Environment Configuration

### Standard Environment Variables
```bash
# Service Identity
SERVICE_NAME=service-name
SERVICE_VERSION=1.0.0
NODE_ENV=development|production

# Database Configuration
DATABASE_URL=postgresql://user:pass@host:5432/database
# or: file:./dev.db (SQLite)
# or: mongodb://user:pass@host:27017/database

# Kafka Configuration
KAFKA_CLIENT_ID=service-name
KAFKA_BROKERS=localhost:9092,localhost:9093
KAFKA_GROUP_ID=service-group

# Inter-Service Communication
ANNOUNCEMENTS_SERVICE_URL=http://localhost:3001
USERS_SERVICE_URL=http://localhost:3002
PAYMENTS_SERVICE_URL=http://localhost:3003

# Logging Configuration
LOG_LEVEL=info|debug|warn|error
LOG_FILE_PATH=./logs/service.log
CORRELATION_ID_HEADER=x-correlation-id

# Security
DVERIFY_API_KEY=your-dverify-key
DVERIFY_API_URL=https://api.dverify.com

# Storage
MINIO_ENDPOINT=localhost:9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
```

## 🎯 Decision History and Rationale

### Why Clean Architecture + DDD?
- **Maintainability**: Clear separation of concerns
- **Testability**: Business logic isolated from infrastructure
- **Flexibility**: Easy to change databases, frameworks, external services
- **Team Productivity**: Clear patterns reduce cognitive load

### Why Hybrid Communication (Kafka + HTTP)?
- **Kafka for Events**: Decoupling, scalability, eventual consistency
- **HTTP for Queries**: Immediate response, strong consistency, simple debugging
- **Evolution Path**: Start with HTTP, optimize to gRPC where needed

### Why Escrow-Sales as Reference Service?
- **Most Complex**: Demonstrates all architectural patterns
- **Business Critical**: Financial transactions require highest quality
- **Complete Implementation**: Only service following full Clean Architecture
- **Pattern Library**: Other services can follow the same patterns

### Database Technology Choices
- **PostgreSQL**: ACID compliance for financial and user data
- **MongoDB**: Flexible schema for product catalogs and content
- **SQLite**: Zero-configuration development environment
- **Elasticsearch**: Specialized search and analytics capabilities

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ with PNPM
- Docker and Docker Compose
- PostgreSQL, MongoDB, Kafka (via Docker)

### Quick Start Commands
```bash
# Install dependencies
pnpm install

# Setup databases
pnpm db:setup

# Start all external services
docker-compose up -d

# Start all microservices
pnpm dev

# Start specific service
pnpm dev:escrow
```

### Development Workflow
1. **Choose a feature** from the business requirements
2. **Create feature branch** following git flow
3. **Follow vertical development** methodology
4. **Implement using Clean Architecture** patterns
5. **Add comprehensive tests** and documentation
6. **Submit for review** with functional commit
7. **Deploy to staging** for integration testing

---

## 📚 Related Documentation

- [Implementation Guide](../04-implementation/implementation-guide.md)
- [Setup Instructions](../02-setup/setup-guide.md)
- [Development Patterns](../01-architecture/development-patterns.md)
- [API Documentation](../03-requirements/api-specifications.md)

---

**Status**: Production-ready architecture validated through implementation
**Last Updated**: 2025-06-20
**Next Review**: Quarterly architecture review and optimization assessment