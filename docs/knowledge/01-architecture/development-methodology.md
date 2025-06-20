# LeBonPlan Development Methodology

## Table of Contents

1. [Philosophy & Core Principles](#philosophy--core-principles)
2. [AI Collaboration Rules](#ai-collaboration-rules)
3. [Vertical Development Approach](#vertical-development-approach)
4. [Code Quality Standards](#code-quality-standards)
5. [Development Workflow](#development-workflow)
6. [Decision Making Process](#decision-making-process)
7. [Architecture Evolution](#architecture-evolution)

---

## Philosophy & Core Principles

### 🎯 Mission Statement

Create production-ready microservices with **Clean Architecture + DDD**, enabling maintainable, scalable, and testable systems that can be extended or replicated months later without starting from scratch.

### 🏗️ Foundational Principles

#### 1. Vertical Development (MANDATORY)
- **One complete feature end-to-end** before moving to the next
- Each commit represents a **100% functional feature**
- Rapid detection of architectural flaws
- **NEVER horizontal approach** (all entities → all repos → all use cases)

#### 2. Architecture First
- **Clean Architecture + DDD** strictly enforced
- Domain-driven design with clear bounded contexts
- Business rules encapsulated in domain entities
- Infrastructure details abstracted through ports

#### 3. Quality Over Speed
- TypeScript strict mode (no `any` types)
- Comprehensive Swagger documentation
- Structured logging with correlation IDs
- Complete test coverage (unit → integration → e2e)

#### 4. AI-Human Collaboration
- AI assists but human validates architectural decisions
- Explicit approval required for design changes
- Context sharing and validation at each step

---

## AI Collaboration Rules

### ⚠️ CRITICAL RULES

#### 1. Always Ask Before Modifying Existing Files
```
❌ BAD: "I'll modify package.json to add dependencies"
✅ GOOD: "I need to see the current package.json content before adding dependencies"
```

**Rationale**: Prevents unintended overwrites and maintains context awareness.

#### 2. Request Validation at Each Step
```
Process: Design → Validate → Implement → Validate → Test → Validate → Commit
```

**Mandatory checkpoints**:
- Architecture decisions
- File structure changes
- Business logic implementation
- Database schema changes

#### 3. Provide Complete Context
- Share relevant file contents when asking for modifications
- Explain architectural decisions and trade-offs
- Include business context for technical choices

#### 4. Respect Existing Patterns
- Study existing well-architected services (escrow-sales-service)
- **IGNORE legacy services** (users, notifications, announcements)
- Maintain consistency with established patterns

### 🤖 AI Assistant Guidelines

#### Communication Protocol
1. **Understand the business context** before proposing technical solutions
2. **Ask clarifying questions** when requirements are ambiguous
3. **Propose alternatives** with pros/cons analysis
4. **Request explicit approval** for architectural decisions
5. **Provide complete file contents**, never fragments

#### Code Generation Standards
- Generate complete, compilable files
- Include all necessary imports and types
- Add comprehensive Swagger documentation
- Implement proper error handling patterns
- Follow established naming conventions

---

## Vertical Development Approach

### 🔄 Feature Development Cycle

#### Phase 1: Analysis & Design
```
Business Requirement → Domain Analysis → Architecture Decision → API Design
```

**Deliverables**:
- Business rules identification
- Domain entity design
- Use case specification
- API contract definition

#### Phase 2: Implementation Order (STRICT)
```
Feature N Implementation:
1. 📋 Database Schema (only this entity/table)
2. 🏗️ Domain Entity with business rules
3. 🔌 Repository interface + concrete implementation
4. ⚙️ Use Cases (Command + Query) with Result<T>
5. 📝 DTOs (Request/Response) with validation
6. 🎯 Controller with complete Swagger documentation
7. 🧪 Tests (unit → integration → e2e)
8. 🔧 Update app.module.ts (providers, injection)
9. ✅ COMMIT - complete functional feature
```

#### Phase 3: Validation & Integration
```
Local Testing → Integration Testing → Documentation Update → Deployment Readiness
```

### 🎯 Feature Prioritization Matrix

#### Priority 1: Core Business Logic
- Entities with critical business rules
- Primary user workflows
- Data consistency requirements

#### Priority 2: Integration Points
- External service communications
- Event-driven workflows
- Cross-service data synchronization

#### Priority 3: Quality & Observability
- Comprehensive logging
- Metrics and monitoring
- Error handling and recovery

### 📋 Implementation Checklist Template

For each feature, ensure:

```markdown
## Feature: [FeatureName]

### Business Requirements
- [ ] Business rules documented and validated
- [ ] Domain boundaries clearly defined
- [ ] Use cases identified and prioritized

### Technical Implementation
- [ ] Database schema created and migrated
- [ ] Domain entity with business rules
- [ ] Repository interface and implementation
- [ ] Use cases with proper error handling
- [ ] DTOs with validation rules
- [ ] Controller with Swagger documentation
- [ ] Unit tests (>80% coverage)
- [ ] Integration tests
- [ ] E2E tests for critical paths

### Quality Assurance
- [ ] TypeScript strict mode compliance
- [ ] Logging implemented with correlation IDs
- [ ] Error scenarios tested
- [ ] Performance considerations addressed
- [ ] Security requirements met

### Documentation
- [ ] API documentation complete
- [ ] Code comments for complex business logic
- [ ] Architecture decisions recorded
- [ ] Deployment instructions updated
```

---

## Code Quality Standards

### 🔧 TypeScript Configuration (MANDATORY)

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "strict": true,                    // ⚠️ MANDATORY
    "noImplicitAny": true,            // ❌ NEVER use 'any'
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "experimentalDecorators": true,    // For NestJS
    "emitDecoratorMetadata": true
  }
}
```

### 📝 Code Structure Standards

#### Clean Architecture Layers
```
src/
├── domain/                    # Business Logic Layer
│   ├── entities/             # Business entities with rules
│   ├── value-objects/        # Immutable value objects
│   ├── enums/               # Business enumerations
│   └── errors/              # Domain-specific errors
├── application/              # Use Cases Layer
│   ├── use-cases/
│   │   ├── commands/        # Write operations
│   │   └── queries/         # Read operations
│   ├── ports/              # Interfaces for external dependencies
│   └── common/             # Result pattern, shared utilities
└── infrastructure/          # Technical Details Layer
    ├── controllers/         # REST API endpoints
    ├── repositories/        # Data persistence implementations
    ├── services/           # External service integrations
    └── dto/               # Request/Response data transfer objects
```

#### Use Case Pattern (MANDATORY)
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
      importantBusinessData: command.businessData
    });

    try {
      // 1. External data validation
      // 2. Business rules validation
      // 3. Transactional persistence
      // 4. Asynchronous events (Kafka)
      // 5. Metrics and logging

      const duration = Date.now() - startTime;
      logger.logUseCaseEnd('CreateEntityUseCase', true, duration, result);
      return Result.success(result);

    } catch (error) {
      const duration = Date.now() - startTime;
      logger.logUseCaseEnd('CreateEntityUseCase', false, duration);
      
      if (error instanceof DomainError) {
        logger.warn(`Domain error: ${error.message}`, {
          errorType: error.constructor.name
        });
        return Result.failure(error.message);
      }
      
      logger.error('Unexpected error', error as Error);
      return Result.failure('An unexpected error occurred');
    }
  }
}
```

### 📚 Documentation Standards

#### Swagger Documentation (MANDATORY)
Every endpoint and DTO must be documented:

```typescript
@ApiOperation({ 
  summary: 'Create new entity',
  description: 'Creates a new entity with comprehensive business validation'
})
@ApiResponse({ 
  status: 201, 
  description: 'Entity created successfully',
  type: CreateEntityResponse 
})
@ApiResponse({ 
  status: 400, 
  description: 'Invalid request or business rule violation',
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
```

#### Code Comments Guidelines
- **Business rules**: Always comment complex business logic
- **External integrations**: Document API contracts and error handling
- **Performance considerations**: Explain optimization decisions
- **Security measures**: Document authentication/authorization logic

### 🧪 Testing Standards

#### Testing Pyramid
```
E2E Tests (10%)
├── Critical user journeys
├── Integration between services
└── End-to-end business workflows

Integration Tests (20%)
├── Controller → Use Case → Repository
├── External service integrations
└── Database operations

Unit Tests (70%)
├── Domain entities business rules
├── Use case logic
├── Repository implementations
└── Utility functions
```

#### Test Structure Template
```typescript
describe('CreateEntityUseCase', () => {
  let useCase: CreateEntityUseCase;
  let mockRepository: jest.Mocked<EntityRepository>;
  let mockExternalService: jest.Mocked<ExternalService>;
  let mockKafkaProducer: jest.Mocked<KafkaProducerService>;

  beforeEach(() => {
    // Setup mocks and test instance
  });

  describe('execute', () => {
    it('should create entity successfully with valid command', async () => {
      // Arrange
      const command = new CreateEntityCommand('valid-data');
      mockRepository.save.mockResolvedValue(expectedEntity);

      // Act
      const result = await useCase.execute(command);

      // Assert
      expect(result.isSuccess).toBe(true);
      expect(result.value).toEqual(expectedResponse);
      expect(mockKafkaProducer.sendEntityCreated).toHaveBeenCalledWith(
        expect.objectContaining({ entityId: expectedEntity.id }),
        expect.any(String)
      );
    });

    it('should return failure when business rule is violated', async () => {
      // Test business rule validation
    });

    it('should handle external service failures gracefully', async () => {
      // Test external dependency failures
    });
  });
});
```

---

## Development Workflow

### 🚀 Project Setup Workflow

#### 1. Environment Preparation
```bash
# Install dependencies
pnpm install

# Setup databases
pnpm db:setup

# Start external services (Docker)
docker-compose up -d

# Verify service health
pnpm health-check
```

#### 2. Service Creation Workflow
```bash
# Create new service
nest generate app new-service-name

# Setup service structure
mkdir -p src/{domain,application,infrastructure}/{entities,use-cases,controllers}

# Initialize database schema
pnpm prisma generate
pnpm prisma migrate dev
```

#### 3. Development Commands
```bash
# Development mode
pnpm dev                        # All services
pnpm dev:service-name          # Specific service

# Building
pnpm build                     # All services
pnpm build:service-name        # Specific service

# Testing
pnpm test                      # All tests
pnpm test:watch               # Watch mode
pnpm test:e2e                 # End-to-end tests

# Code quality
pnpm lint                     # Linting
pnpm format                   # Code formatting
```

### 🔄 Feature Development Workflow

#### Step 1: Analysis & Design
1. **Analyze business requirements**
   - Identify domain entities and rules
   - Define use cases and workflows
   - Map external dependencies

2. **Create architectural design**
   - Domain model design
   - API contract specification
   - Database schema design
   - Event flow definition

3. **Validate design with stakeholders**
   - Review business rules accuracy
   - Confirm API contracts
   - Verify integration points

#### Step 2: Implementation
1. **Database Schema**
   ```bash
   # Update Prisma schema
   vim prisma/schema.prisma
   
   # Generate migration
   pnpm prisma migrate dev --name feature-name
   
   # Verify schema
   pnpm prisma studio
   ```

2. **Domain Layer**
   ```bash
   # Create domain files
   touch src/domain/entities/entity-name.entity.ts
   touch src/domain/errors/entity-specific.error.ts
   ```

3. **Application Layer**
   ```bash
   # Create use cases
   touch src/application/use-cases/commands/create-entity.usecase.ts
   touch src/application/use-cases/queries/get-entity.usecase.ts
   touch src/application/ports/entity.repository.ts
   ```

4. **Infrastructure Layer**
   ```bash
   # Create infrastructure components
   touch src/infrastructure/repositories/prisma-entity.repository.ts
   touch src/infrastructure/controllers/entity.controller.ts
   touch src/infrastructure/dto/create-entity.request.ts
   touch src/infrastructure/dto/create-entity.response.ts
   ```

#### Step 3: Testing & Validation
1. **Unit Tests**
   ```bash
   # Create test files
   touch test/unit/domain/entity-name.entity.spec.ts
   touch test/unit/application/create-entity.usecase.spec.ts
   
   # Run tests
   pnpm test:watch
   ```

2. **Integration Tests**
   ```bash
   # Create integration tests
   touch test/integration/entity.controller.spec.ts
   
   # Run integration tests
   pnpm test:integration
   ```

3. **E2E Tests**
   ```bash
   # Create E2E tests
   touch test/e2e/entity.e2e-spec.ts
   
   # Run E2E tests
   pnpm test:e2e
   ```

#### Step 4: Documentation & Deployment
1. **Update documentation**
   - API documentation (Swagger)
   - Code comments
   - Architecture decisions

2. **Commit changes**
   ```bash
   # Stage changes
   git add .
   
   # Commit with descriptive message
   git commit -m "feat(service-name): implement feature-name with complete workflow
   
   - Add domain entity with business rules
   - Implement use cases with Result pattern
   - Create REST endpoints with Swagger docs
   - Add comprehensive tests
   - Update database schema
   
   🤖 Generated with Claude Code
   
   Co-Authored-By: Claude <noreply@anthropic.com>"
   ```

### 🔄 Code Review Workflow

#### Pre-Review Checklist
- [ ] All tests passing
- [ ] TypeScript strict mode compliance
- [ ] Swagger documentation complete
- [ ] Logging implemented with correlation IDs
- [ ] Error handling implemented
- [ ] Business rules validated

#### Review Criteria
1. **Architecture Compliance**
   - Clean Architecture layers respected
   - Domain-driven design principles followed
   - Proper separation of concerns

2. **Code Quality**
   - TypeScript best practices
   - Proper error handling
   - Comprehensive test coverage
   - Clear and maintainable code

3. **Business Logic**
   - Business rules correctly implemented
   - Edge cases handled
   - Data validation comprehensive
   - User experience considerations

---

## Decision Making Process

### 🎯 Architecture Decision Records (ADR)

#### Decision Template
```markdown
# ADR-XXXX: [Decision Title]

## Status
[Proposed | Accepted | Rejected | Superseded]

## Context
[Describe the situation requiring a decision]

## Decision
[State the architectural decision]

## Rationale
[Explain why this decision was made]

## Consequences
[Describe the resulting context after applying the decision]

## Alternatives Considered
[List other options that were evaluated]

## Implementation Notes
[Technical details and implementation guidance]
```

#### Decision Categories

##### 1. Communication Architecture
**Decision**: Hybrid communication pattern
- **Kafka Events**: Fire-and-forget, notifications, analytics, decoupling
- **HTTP/gRPC**: Request-response, data retrieval, critical operations
- **Never @MessagePattern + Kafka**: Anti-pattern for request-response

**Rationale**: 
- Kafka optimized for event streaming and decoupling
- HTTP/gRPC better for synchronous data exchange
- Clear separation of concerns

##### 2. Data Consistency Strategy
**Decision**: Mixed consistency model
- **Strong Consistency**: Financial data, orders, negotiations
- **Eventual Consistency**: Analytics, notifications, logs
- **Saga Pattern**: Future consideration for complex workflows

**Rationale**:
- Critical business data requires strong consistency
- Non-critical data can tolerate eventual consistency
- Performance optimization where appropriate

##### 3. Error Handling Strategy
**Decision**: Layered error handling
- **Domain Errors**: Business rule violations
- **Technical Errors**: Infrastructure failures
- **Result Pattern**: Consistent error propagation

**Implementation**:
```typescript
// Domain error hierarchy
export abstract class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

export class BusinessRuleViolationError extends DomainError {}
export class EntityNotFoundError extends DomainError {}
export class UnauthorizedOperationError extends DomainError {}
```

### 📊 Performance vs Complexity Trade-offs

#### Decision Matrix
| Aspect | Simple Approach | Complex Approach | Decision Criteria |
|--------|----------------|------------------|-------------------|
| Communication | HTTP | gRPC/TCP | Start simple, measure, then optimize |
| Database | Relational | NoSQL/CQRS | Start relational, evolve based on scale |
| Architecture | Modular monolith | Full microservices | Start modular, split when necessary |
| Caching | Application-level | Distributed cache | Implement when performance demands |

#### Evolution Strategy
1. **Start Simple**
   - HTTP communication
   - Relational database
   - Modular monolith structure

2. **Measure Performance**
   - Profile bottlenecks
   - Identify scaling issues
   - Monitor business metrics

3. **Evolve Progressively**
   - HTTP → gRPC for high-frequency calls
   - SQL → NoSQL for specific use cases
   - Monolith → Microservices when domains are stable

### 🔄 Technology Selection Process

#### Evaluation Criteria
1. **Alignment with Business Goals**
   - Time to market requirements
   - Scalability expectations
   - Team expertise

2. **Technical Considerations**
   - Performance characteristics
   - Maintainability
   - Integration complexity
   - Community support

3. **Risk Assessment**
   - Technology maturity
   - Learning curve
   - Vendor lock-in potential
   - Migration complexity

#### Documentation Requirements
Every technology decision must include:
- **Business justification**
- **Technical analysis**
- **Risk assessment**
- **Implementation timeline**
- **Success metrics**

---

## Architecture Evolution

### 🏗️ Evolution Principles

#### 1. Incremental Architecture
- **Start with working solutions**
- **Evolve based on real requirements**
- **Measure before optimizing**
- **Document evolution rationale**

#### 2. Backward Compatibility
- **Maintain API contracts**
- **Graceful deprecation strategies**
- **Version management**
- **Migration pathways**

#### 3. Learning from Implementation
- **Regular architecture reviews**
- **Post-implementation retrospectives**
- **Pattern identification and extraction**
- **Knowledge sharing and documentation**

### 📈 Complexity Management

#### Modularization Strategy
When a service grows beyond 5 use cases:

```
src/
├── core-entities/           # CoreEntitiesModule
├── related-entities/        # RelatedEntitiesModule  
├── business-workflows/      # BusinessWorkflowsModule
├── integrations/           # IntegrationsModule
└── shared/                 # SharedModule
```

#### Bounded Context Identification
For complex domains:

```
src/
├── sales-context/          # Sales and negotiation
├── payment-context/        # Payments and billing  
├── logistics-context/      # Delivery and tracking
└── shared-kernel/         # Shared types and utilities
```

### 🚫 Anti-Patterns to Avoid

#### Architecture Anti-Patterns
- ❌ **Existing services as reference** (users, notifications, announcements)
- ❌ **Horizontal development** (all entities then all repositories)
- ❌ **@MessagePattern with Kafka** (use HTTP/gRPC for request-response)
- ❌ **Overloaded app.module.ts** (20+ providers without modularization)

#### Code Anti-Patterns
- ❌ **'any' type usage** in TypeScript
- ❌ **Use cases without Result<T>** pattern
- ❌ **Controllers without Swagger** documentation
- ❌ **Unstructured logging** without correlation IDs

#### Process Anti-Patterns
- ❌ **Modifying files without context** understanding
- ❌ **Multiple features simultaneously**
- ❌ **Ignoring unit/integration tests**
- ❌ **Fragmented non-functional commits**

### 🎓 Team Knowledge Management

#### Knowledge Transfer Strategy
1. **Documentation First**
   - Architecture decisions recorded
   - Patterns and practices documented
   - Code examples and templates

2. **Pair Programming**
   - AI-human collaboration patterns
   - Knowledge sharing sessions
   - Code review best practices

3. **Continuous Learning**
   - Regular architecture reviews
   - Technology evaluation sessions
   - Industry best practices adoption

#### Success Metrics
- **Code Quality**: TypeScript strict compliance, test coverage
- **Architecture Health**: Clear separation of concerns, low coupling
- **Developer Productivity**: Feature delivery velocity, reduced bugs
- **System Reliability**: Uptime, error rates, performance metrics

---

## Conclusion

This methodology ensures consistent, high-quality development across the LeBonPlan platform by:

1. **Enforcing architectural standards** through Clean Architecture + DDD
2. **Enabling AI-human collaboration** through clear communication protocols
3. **Maintaining code quality** through strict TypeScript and comprehensive testing
4. **Supporting evolution** through documented decision-making and incremental improvement

The methodology is designed to scale with the project, from initial development through production deployment and ongoing maintenance.

**Remember**: Quality over speed, vertical development over horizontal, and always validate before proceeding.