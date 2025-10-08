# Technical Patterns Reference - LeBonPlan Architecture

## Document Purpose

This document consolidates validated technical patterns extracted from production experience with NestJS microservices architecture. These patterns represent battle-tested solutions that can be immediately applied to accelerate development while maintaining code quality and architectural consistency.

**Source Authority**: Patterns validated on LeBonPlan e-commerce platform with NestJS + TypeScript + Clean Architecture + DDD + Kafka.

## Core Architectural Patterns

### 1. Use Cases Pattern (System Heart)

The Use Cases pattern is the cornerstone of our Clean Architecture implementation. Each use case represents a single business operation with consistent structure and error handling.

**Template Structure:**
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
      criticalBusinessData: command.businessData
    });

    try {
      // 1. External data validation (HTTP synchronous)
      const externalValidation = await this.externalService.validateEntity(command.entityId);
      if (!externalValidation) {
        return Result.failure('External validation failed');
      }

      // 2. Business rules (Domain Layer)
      const entity = Entity.create(command.toEntityData());
      
      // 3. Persistence (Infrastructure)
      const savedEntity = await this.repository.save(entity);
      
      // 4. Asynchronous events (Kafka)
      await this.kafkaProducer.sendEntityCreated({
        entityId: savedEntity.id,
        entityType: savedEntity.type,
        businessContext: savedEntity.relevantBusinessData
      }, logger.getCorrelationId());

      // 5. Logging and metrics
      const duration = Date.now() - startTime;
      logger.logUseCaseEnd('CreateEntityUseCase', true, duration, {
        entityId: savedEntity.id,
        businessMetric: savedEntity.computedValue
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
      
      logger.error('Unexpected error in CreateEntityUseCase', error as Error);
      return Result.failure('An unexpected error occurred');
    }
  }
}
```

**Key Principles:**
- One class per use case with single `execute()` method
- Consistent logging at start/end with metrics
- External calls first, then domain logic, then persistence
- Asynchronous events after successful persistence
- Structured error handling with domain vs technical errors

### 2. Result Pattern (Functional Error Handling)

The Result pattern eliminates exceptions for business flow control and provides type-safe error handling.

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
  
  get value(): T { 
    if (!this._isSuccess) throw new Error('Cannot get value from failed result');
    return this._value!; 
  }
  
  get error(): string { 
    if (this._isSuccess) throw new Error('Cannot get error from successful result');
    return this._error!; 
  }

  // Utility methods for chaining
  map<U>(fn: (value: T) => U): Result<U> {
    if (this.isFailure) return Result.failure(this.error);
    return Result.success(fn(this.value));
  }

  flatMap<U>(fn: (value: T) => Result<U>): Result<U> {
    if (this.isFailure) return Result.failure(this.error);
    return fn(this.value);
  }
}
```

**Usage in Controllers:**
```typescript
@Post()
async create(@Body() request: CreateEntityRequest): Promise<CreateEntityResponse> {
  const command = new CreateEntityCommand(request.property1, request.property2);
  const result = await this.createEntityUseCase.execute(command);
  
  if (result.isFailure) {
    throw new BadRequestException(result.error);
  }
  
  return result.value;
}
```

### 3. Repository Pattern with Abstraction

Repositories provide a clean abstraction over data access, enabling easy testing and swapping of persistence technologies.

**Interface Definition:**
```typescript
export interface EntityRepository {
  findById(id: string): Promise<Entity | null>;
  findByUserId(userId: string): Promise<Entity[]>;
  save(entity: Entity): Promise<Entity>;
  delete(id: string): Promise<void>;
  exists(id: string): Promise<boolean>;
  findByCriteria(criteria: EntityCriteria): Promise<Entity[]>;
}
```

**Implementation Template:**
```typescript
@Injectable()
export class PrismaEntityRepository implements EntityRepository {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly logger: LoggerService
  ) {}

  async save(entity: Entity): Promise<Entity> {
    try {
      this.logger.debug('Saving entity', {
        entityId: entity.id,
        entityType: entity.constructor.name
      });

      const result = await this.prisma.$transaction(async (tx) => {
        const savedEntity = await tx.entity.upsert({
          where: { id: entity.id },
          create: {
            id: entity.id,
            property1: entity.property1,
            property2: entity.property2,
            createdAt: entity.createdAt,
            updatedAt: entity.updatedAt
          },
          update: {
            property1: entity.property1,
            property2: entity.property2,
            updatedAt: entity.updatedAt
          }
        });

        return savedEntity;
      });

      const domainEntity = this.mapToDomain(result);
      
      this.logger.info('Entity saved successfully', {
        entityId: domainEntity.id
      });

      return domainEntity;

    } catch (error) {
      this.logger.error('Error saving entity', error as Error, {
        entityId: entity.id
      });
      throw error;
    }
  }

  private mapToDomain(prismaData: any): Entity {
    return new Entity(
      prismaData.id,
      prismaData.property1,
      prismaData.property2,
      prismaData.createdAt,
      prismaData.updatedAt
    );
  }
}
```

**Dependency Injection Pattern:**
```typescript
// Injection tokens for decoupling
export const ENTITY_REPOSITORY = Symbol('EntityRepository');
export const BUSINESS_SERVICE = Symbol('BusinessService');
export const EXTERNAL_VALIDATOR = Symbol('ExternalValidator');

// Module configuration
providers: [
  // Use Cases
  CreateEntityUseCase,
  GetEntityUseCase,
  UpdateEntityUseCase,
  
  // Repositories (abstract)
  {
    provide: ENTITY_REPOSITORY,
    useClass: PrismaEntityRepository // or MongoEntityRepository
  },
  
  // External services (testable)
  {
    provide: EXTERNAL_VALIDATOR,
    useClass: process.env.NODE_ENV === 'test' 
      ? MockValidatorService 
      : HttpValidatorService
  }
]
```

## Communication Patterns

### 1. Hybrid Communication Architecture

Our communication strategy uses different patterns for different purposes:

**Kafka for Events (Asynchronous)**
```typescript
// Producer configuration (business services)
KafkaModule.forProducer({
  clientId: process.env.KAFKA_CLIENT_ID || 'business-service',
  brokers: (process.env.KAFKA_BROKERS || '127.0.0.1:9092').split(','),
  groupId: process.env.KAFKA_GROUP_ID || 'business-group'
});

// Usage in use cases
await kafkaProducer.sendBusinessEvent(payload, logger.getCorrelationId());

// Consumer configuration (reactive services)
KafkaModule.forRoot({
  clientId: 'notification-service',
  brokers: ['127.0.0.1:9092'],
  groupId: 'notification-processors'
});

// Event handlers
@EventPattern('business.entity.created')
async handleEntityCreated(@Payload() message: KafkaMessage, @Ctx() context: KafkaContext) {
  this.logger.setCorrelationId(message.correlationId);
  await this.processBusinessEvent(message.payload);
}
```

**HTTP/gRPC for Requests (Synchronous)**
```typescript
// Intelligent client with fallback
CommunicationModule.forRoot({
  services: [
    {
      serviceName: 'external-data-service',
      enabled: true,
      fallbackOrder: ['http'], // Start simple
      endpoints: [
        {
          name: 'http',
          enabled: true,
          config: {
            url: process.env.EXTERNAL_SERVICE_URL || 'http://localhost:3001',
            timeout: 5000,
            retries: 3
          }
        }
      ]
    }
  ]
});

// Usage in use cases
const externalData = await externalServiceClient.getData(entityId);
```

### 2. Event Patterns and Naming

**Event Naming Convention:**
```typescript
export const BUSINESS_EVENTS = {
  // Pattern: {domain}.{action}
  ENTITY_CREATED: 'business.entity.created',
  ENTITY_UPDATED: 'business.entity.updated',
  WORKFLOW_STARTED: 'business.workflow.started',
  WORKFLOW_COMPLETED: 'business.workflow.completed',
  
  // Cross-domain events
  PAYMENT_INITIATED: 'payment.initiated',
  PAYMENT_COMPLETED: 'payment.completed',
  NOTIFICATION_SEND: 'notification.send'
} as const;

export type KafkaEventType = typeof BUSINESS_EVENTS[keyof typeof BUSINESS_EVENTS];
```

**Event Handler Pattern:**
```typescript
@EventPattern(BUSINESS_EVENTS.ENTITY_CREATED)
async handleEntityCreated(
  @Payload() message: KafkaMessage<EntityCreatedPayload>, 
  @Ctx() context: KafkaContext
) {
  const logger = this.logger.child({ correlationId: message.correlationId });
  
  try {
    logger.info('Processing entity created event', {
      entityId: message.payload.entityId,
      eventType: BUSINESS_EVENTS.ENTITY_CREATED
    });

    const result = await this.processEntityCreatedUseCase.execute({
      entityId: message.payload.entityId,
      entityType: message.payload.entityType
    }, logger);

    if (result.isFailure) {
      logger.error('Failed to process entity created event', {
        error: result.error,
        entityId: message.payload.entityId
      });
      // Handle retry logic or dead letter queue
    }

  } catch (error) {
    logger.error('Unexpected error processing entity created event', error as Error);
    throw error; // Let Kafka handle retry
  }
}
```

### 3. Error Handling Patterns

**Domain Error Hierarchy:**
```typescript
export abstract class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

export class BusinessRuleViolationError extends DomainError {}
export class EntityNotFoundError extends DomainError {}
export class UnauthorizedOperationError extends DomainError {}
export class ConcurrencyError extends DomainError {}

// Usage in entities
if (!this.canPerformOperation()) {
  throw new BusinessRuleViolationError('Entity cannot perform this operation in current state');
}
```

**Controller Error Handling:**
```typescript
@Post()
@ApiResponse({ status: 400, description: 'Business rule violation' })
@ApiResponse({ status: 404, description: 'Entity not found' })
async create(@Body() request: CreateEntityRequest): Promise<CreateEntityResponse> {
  const result = await this.createUseCase.execute(request.toCommand());
  
  if (result.isFailure) {
    // Map domain errors to HTTP status codes
    if (result.error.includes('not found')) {
      throw new NotFoundException(result.error);
    }
    throw new BadRequestException(result.error);
  }
  
  return result.value;
}
```

## Data Patterns

### 1. Domain Entity Design

**Entity with Business Rules:**
```typescript
export class BusinessEntity {
  constructor(
    public readonly id: string,
    public readonly criticalProperty: string,
    public readonly businessValue: number,
    public readonly status: EntityStatus,
    public readonly createdAt: Date = new Date(),
    public readonly updatedAt: Date = new Date()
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

  // Computed properties (business logic)
  get computedBusinessMetric(): number {
    return this.businessValue * this.getBusinessMultiplier();
  }

  get isActive(): boolean {
    return this.status === EntityStatus.ACTIVE;
  }

  // Business methods
  public performBusinessOperation(): void {
    if (!this.canPerformOperation()) {
      throw new BusinessRuleViolationError('Cannot perform operation in current state');
    }
    // Business logic implementation
  }

  public canPerformOperation(): boolean {
    return this.isActive && this.businessValue > 0;
  }

  private isValidBusinessState(): boolean {
    // Complex business validation logic
    return true;
  }

  private getBusinessMultiplier(): number {
    // Business calculation logic
    return 1.0;
  }

  // Factory methods
  static create(data: CreateEntityData): BusinessEntity {
    return new BusinessEntity(
      generateId(),
      data.criticalProperty,
      data.businessValue,
      EntityStatus.PENDING
    );
  }

  static fromPersistence(data: EntityPersistenceData): BusinessEntity {
    return new BusinessEntity(
      data.id,
      data.criticalProperty,
      data.businessValue,
      data.status,
      data.createdAt,
      data.updatedAt
    );
  }
}
```

### 2. Value Objects Pattern

```typescript
export class Money {
  constructor(
    public readonly amount: number,
    public readonly currency: string = 'XAF'
  ) {
    this.validate();
  }

  private validate(): void {
    if (this.amount < 0) {
      throw new DomainError('Money amount cannot be negative');
    }
    if (!this.currency || this.currency.length !== 3) {
      throw new DomainError('Invalid currency code');
    }
  }

  add(other: Money): Money {
    if (other.currency !== this.currency) {
      throw new DomainError('Cannot add money with different currencies');
    }
    return new Money(this.amount + other.amount, this.currency);
  }

  multiply(factor: number): Money {
    return new Money(this.amount * factor, this.currency);
  }

  equals(other: Money): boolean {
    return this.amount === other.amount && this.currency === other.currency;
  }

  toString(): string {
    return `${this.amount} ${this.currency}`;
  }
}
```

### 3. DTO Validation Pattern

**Request/Response DTOs:**
```typescript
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
    description: 'Entity value in cents (FCFA)',
    example: 50000,
    minimum: 1
  })
  @IsNumber()
  @Min(1)
  @Max(999999999)
  value: number;

  @ApiProperty({ 
    description: 'Entity status',
    enum: EntityStatus,
    example: EntityStatus.ACTIVE
  })
  @IsEnum(EntityStatus)
  status: EntityStatus;

  @ApiProperty({ 
    description: 'Optional metadata',
    required: false
  })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;

  // Transform to command
  toCommand(): CreateEntityCommand {
    return new CreateEntityCommand(
      this.entityId,
      this.value,
      this.status,
      this.metadata
    );
  }
}

export class CreateEntityResponse {
  @ApiProperty({ 
    description: 'Created entity ID',
    example: 'entity_123456789'
  })
  entityId: string;

  @ApiProperty({ 
    description: 'Success message'
  })
  message: string;

  @ApiProperty({ 
    description: 'Creation timestamp'
  })
  createdAt: Date;

  constructor(entityId: string, message: string, createdAt: Date) {
    this.entityId = entityId;
    this.message = message;
    this.createdAt = createdAt;
  }
}
```

## Anti-Patterns to Avoid

### 1. Architectural Anti-Patterns

**❌ Business Logic in Controllers**
```typescript
// DON'T DO THIS
@Post()
async create(@Body() request: CreateEntityRequest) {
  // Business logic in controller - WRONG!
  if (request.value <= 0) {
    throw new BadRequestException('Value must be positive');
  }
  
  const entity = new Entity(request.entityId, request.value);
  return await this.repository.save(entity);
}
```

**✅ Correct Approach**
```typescript
@Post()
async create(@Body() request: CreateEntityRequest) {
  const result = await this.createEntityUseCase.execute(request.toCommand());
  if (result.isFailure) {
    throw new BadRequestException(result.error);
  }
  return result.value;
}
```

**❌ Use Cases Without Result Pattern**
```typescript
// DON'T DO THIS - throwing exceptions for flow control
async execute(command: CreateEntityCommand): Promise<Entity> {
  if (!command.isValid()) {
    throw new BadRequestException('Invalid command');
  }
  return await this.repository.save(entity);
}
```

**❌ @MessagePattern with Kafka**
```typescript
// ANTI-PATTERN - don't use MessagePattern for Kafka
@MessagePattern('entity.created') // WRONG for Kafka
async handleEntityCreated(data: any) {
  // This breaks request-response assumptions
}

// CORRECT - use EventPattern for Kafka
@EventPattern('entity.created')
async handleEntityCreated(@Payload() message: KafkaMessage) {
  // Fire-and-forget processing
}
```

### 2. Development Anti-Patterns

**❌ Horizontal Development**
```
DON'T: All entities → All repositories → All use cases → All controllers
This breaks early feedback and makes architecture problems invisible
```

**✅ Vertical Development**
```
DO: Feature A complete → Feature B complete → Feature C complete
Each feature goes through all layers before moving to the next
```

**❌ Anemic Domain Model**
```typescript
// DON'T DO THIS - entity without business logic
export class Order {
  id: string;
  amount: number;
  status: string;
  // No business methods, just data
}
```

**✅ Rich Domain Model**
```typescript
export class Order {
  constructor(
    public readonly id: string,
    private _amount: number,
    private _status: OrderStatus
  ) {
    this.validateBusinessRules();
  }

  // Business methods
  public confirm(): void {
    if (!this.canConfirm()) {
      throw new BusinessRuleViolationError('Order cannot be confirmed');
    }
    this._status = OrderStatus.CONFIRMED;
  }

  public canConfirm(): boolean {
    return this._status === OrderStatus.PENDING && this._amount > 0;
  }

  get amount(): number { return this._amount; }
  get status(): OrderStatus { return this._status; }
}
```

## Implementation Templates

### 1. Complete Feature Template

**Command Creation Script:**
```bash
# From service root directory
mkdir -p src/domain/entities src/application/use-cases/{commands,queries} src/application/ports src/infrastructure/{repositories,dto,controllers} test/{unit,integration}

# Domain
touch src/domain/entities/entity-name.entity.ts

# Application  
touch src/application/use-cases/commands/create-entity.{usecase,command}.ts
touch src/application/use-cases/queries/get-entity.{usecase,query}.ts
touch src/application/ports/entity.repository.ts

# Infrastructure
touch src/infrastructure/repositories/prisma-entity.repository.ts
touch src/infrastructure/dto/{create,get}-entity.{request,response}.ts
touch src/infrastructure/controllers/entity.controller.ts

# Tests
touch test/unit/domain/entity-name.entity.spec.ts
touch test/unit/application/create-entity.usecase.spec.ts
touch test/integration/entity.controller.spec.ts
```

### 2. Module Configuration Template

```typescript
@Module({
  imports: [
    // Shared modules
    LoggingModule,
    KafkaModule.forProducer({
      clientId: 'service-name',
      brokers: process.env.KAFKA_BROKERS?.split(',') || ['127.0.0.1:9092']
    }),
    
    // External service communication
    CommunicationModule.forRoot({
      services: [
        {
          serviceName: 'external-service',
          enabled: true,
          fallbackOrder: ['http'],
          endpoints: [
            {
              name: 'http',
              enabled: true,
              config: {
                url: process.env.EXTERNAL_SERVICE_URL || 'http://localhost:3001',
                timeout: 5000
              }
            }
          ]
        }
      ]
    })
  ],
  controllers: [EntityController],
  providers: [
    // Use Cases
    CreateEntityUseCase,
    GetEntityUseCase,
    UpdateEntityUseCase,
    
    // Repositories
    {
      provide: ENTITY_REPOSITORY,
      useClass: PrismaEntityRepository
    },
    
    // External Services
    {
      provide: EXTERNAL_SERVICE,
      useClass: process.env.NODE_ENV === 'test' 
        ? MockExternalService 
        : HttpExternalService
    }
  ],
  exports: [ENTITY_REPOSITORY, CreateEntityUseCase]
})
export class EntitiesModule {}
```

### 3. Test Templates

**Unit Test Template:**
```typescript
describe('CreateEntityUseCase', () => {
  let useCase: CreateEntityUseCase;
  let repository: jest.Mocked<EntityRepository>;
  let externalService: jest.Mocked<ExternalService>;
  let kafkaProducer: jest.Mocked<KafkaProducerService>;
  let logger: jest.Mocked<LoggerService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreateEntityUseCase,
        {
          provide: ENTITY_REPOSITORY,
          useValue: createMockRepository()
        },
        {
          provide: EXTERNAL_SERVICE,
          useValue: createMockExternalService()
        },
        {
          provide: KafkaProducerService,
          useValue: createMockKafkaProducer()
        },
        {
          provide: LoggerService,
          useValue: createMockLogger()
        }
      ]
    }).compile();

    useCase = module.get<CreateEntityUseCase>(CreateEntityUseCase);
    repository = module.get(ENTITY_REPOSITORY);
    externalService = module.get(EXTERNAL_SERVICE);
    kafkaProducer = module.get(KafkaProducerService);
    logger = module.get(LoggerService);
  });

  describe('execute', () => {
    it('should create entity successfully', async () => {
      // Arrange
      const command = new CreateEntityCommand('test-id', 'test-property', 100);
      const expectedEntity = Entity.create({ 
        id: 'test-id', 
        property: 'test-property', 
        value: 100 
      });

      externalService.validateEntity.mockResolvedValue(true);
      repository.save.mockResolvedValue(expectedEntity);
      logger.getCorrelationId.mockReturnValue('correlation-123');

      // Act
      const result = await useCase.execute(command);

      // Assert
      expect(result.isSuccess).toBe(true);
      expect(result.value.entityId).toBe('test-id');
      expect(repository.save).toHaveBeenCalledWith(expect.objectContaining({
        id: 'test-id'
      }));
      expect(kafkaProducer.sendEntityCreated).toHaveBeenCalledWith(
        expect.objectContaining({
          entityId: 'test-id'
        }),
        'correlation-123'
      );
    });

    it('should return failure when external validation fails', async () => {
      // Arrange
      const command = new CreateEntityCommand('test-id', 'test-property', 100);
      externalService.validateEntity.mockResolvedValue(false);

      // Act
      const result = await useCase.execute(command);

      // Assert
      expect(result.isFailure).toBe(true);
      expect(result.error).toBe('External validation failed');
      expect(repository.save).not.toHaveBeenCalled();
    });
  });
});
```

## Shared Packages Configuration

### 1. Logging Module Setup

```typescript
// packages/shared-logging/src/logging.module.ts
LoggingModule.forRoot({
  service: process.env.SERVICE_NAME || 'unknown-service',
  level: process.env.LOG_LEVEL as any || 'info',
  enableConsole: process.env.NODE_ENV !== 'production',
  enableFile: process.env.NODE_ENV === 'production',
  filePath: process.env.LOG_FILE_PATH || './logs/service.log'
});

// Usage in use cases
logger.logUseCaseStart('UseCaseName', inputContext);
logger.logUseCaseEnd('UseCaseName', success, duration, outputContext);
logger.setCorrelationId(correlationId);
```

### 2. Kafka Module Setup

```typescript
// Producer configuration
KafkaModule.forProducer({
  clientId: process.env.KAFKA_CLIENT_ID || 'service-name',
  brokers: (process.env.KAFKA_BROKERS || '127.0.0.1:9092').split(','),
  groupId: process.env.KAFKA_GROUP_ID || 'service-group'
});

// Consumer configuration
KafkaModule.forRoot({
  clientId: 'consumer-service',
  brokers: ['127.0.0.1:9092'],
  groupId: 'consumer-group'
});

// Typed events
export const BUSINESS_EVENTS = {
  ENTITY_CREATED: 'business.entity.created',
  ENTITY_UPDATED: 'business.entity.updated',
  WORKFLOW_STARTED: 'business.workflow.started'
} as const;
```

## Evolution Notes

### Pattern Refinements Through Experience

1. **Use Cases Evolution**: Started with simple service methods, evolved to full use case pattern with Result<T> for better error handling and testability.

2. **Communication Strategy**: Initially pure HTTP, evolved to hybrid Kafka/HTTP based on communication patterns (events vs requests).

3. **Error Handling**: Moved from exceptions everywhere to Result pattern for business flow, exceptions only for technical errors.

4. **Dependency Injection**: Enhanced with symbol tokens for better abstraction and easier testing.

5. **Logging Strategy**: Evolved from simple console logs to structured logging with correlation IDs for distributed tracing.

## Quality Gates

### Development Checklist

For each feature implementation:

- [ ] Domain entity with business rules and validation
- [ ] Repository interface and implementation
- [ ] Use case with Result<T> pattern
- [ ] Command/Query objects
- [ ] Controller with Swagger documentation
- [ ] Request/Response DTOs with validation
- [ ] Unit tests for domain logic
- [ ] Integration tests for use cases
- [ ] E2E tests for controllers
- [ ] Proper error handling and logging
- [ ] Kafka events for state changes
- [ ] Documentation updates

### Architecture Validation

Signs of good architecture:
- ✅ Business logic in domain entities
- ✅ Use cases orchestrate without business rules
- ✅ Controllers are thin adapters
- ✅ Repository pattern abstracts persistence
- ✅ Result pattern for error handling
- ✅ Proper separation of concerns

Warning signs:
- ⚠️ app.module.ts > 20 providers (needs modularization)
- ⚠️ Use cases > 100 lines (needs decomposition)
- ⚠️ Business logic in controllers
- ⚠️ Anemic domain models
- ⚠️ Direct use case to use case calls

## Conclusion

These patterns represent production-validated solutions for building scalable, maintainable microservices with NestJS. They provide:

- **Consistency**: Standardized approach across all services
- **Quality**: Built-in error handling, logging, and testing patterns
- **Scalability**: Clean architecture that grows with complexity
- **Maintainability**: Clear separation of concerns and responsibilities
- **Testability**: Dependency injection and abstraction enable comprehensive testing

Use these patterns as building blocks to accelerate development while maintaining high code quality and architectural integrity.