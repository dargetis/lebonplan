# Integration Patterns - Inter-Service Communication and Integration

## Document Purpose

This document defines validated integration patterns for inter-service communication in the LeBonPlan microservices architecture. These patterns ensure consistent, reliable, and maintainable integration between services while preserving service autonomy and system resilience.

**Source Authority**: Patterns validated through production implementation of escrow-sales-service and architectural analysis of system requirements.

---

## Integration Architecture Overview

### Communication Strategy Philosophy

The LeBonPlan platform employs a **hybrid communication architecture** that optimizes for different interaction patterns:

- **Kafka Events**: Asynchronous, fire-and-forget, eventual consistency
- **HTTP/gRPC**: Synchronous, request-response, immediate consistency
- **TCP**: Future high-performance optimization (planned)

### Architectural Principles

1. **Service Autonomy**: Each service owns its data and business logic
2. **Loose Coupling**: Services interact through well-defined contracts
3. **Event-Driven Design**: State changes trigger events for interested services
4. **Resilience**: Circuit breakers, retries, and graceful degradation
5. **Observability**: Correlation IDs and distributed tracing

---

## 🔄 Kafka Event Patterns (Asynchronous Integration)

### Event-Driven Architecture Principles

**Use Kafka Events For**:
- State change notifications
- Cross-service data synchronization
- Analytics and auditing
- Decoupling services
- Eventual consistency scenarios

**Do NOT Use Kafka For**:
- Request-response patterns
- Immediate data retrieval
- Strong consistency requirements
- Critical path operations requiring immediate feedback

### Event Naming Convention

```typescript
export const KAFKA_EVENTS = {
  // Pattern: {domain}.{entity}.{action}
  
  // User Domain
  USER_REGISTERED: 'user.user.registered',
  USER_VERIFIED: 'user.user.verified',
  USER_PROFILE_UPDATED: 'user.user.profile_updated',
  USER_ROLE_CHANGED: 'user.user.role_changed',
  
  // Announcement Domain
  ANNOUNCEMENT_CREATED: 'announcement.announcement.created',
  ANNOUNCEMENT_UPDATED: 'announcement.announcement.updated',
  ANNOUNCEMENT_PROMOTED: 'announcement.announcement.promoted',
  ANNOUNCEMENT_EXPIRED: 'announcement.announcement.expired',
  
  // Negotiation Domain
  NEGOTIATION_STARTED: 'negotiation.negotiation.started',
  NEGOTIATION_MESSAGE_SENT: 'negotiation.message.sent',
  NEGOTIATION_ACCEPTED: 'negotiation.negotiation.accepted',
  NEGOTIATION_REJECTED: 'negotiation.negotiation.rejected',
  COUPON_GENERATED: 'negotiation.coupon.generated',
  COUPON_USED: 'negotiation.coupon.used',
  
  // Cart Domain
  CART_ITEM_ADDED: 'cart.item.added',
  CART_ITEM_REMOVED: 'cart.item.removed',
  CART_CLEARED: 'cart.cart.cleared',
  
  // Order Domain
  ORDER_CREATED: 'order.order.created',
  ORDER_UPDATED: 'order.order.updated',
  ORDER_CANCELLED: 'order.order.cancelled',
  
  // Escrow Domain
  ESCROW_CREATED: 'escrow.escrow.created',
  ESCROW_FUNDS_LOCKED: 'escrow.escrow.funds_locked',
  ESCROW_FUNDS_RELEASED: 'escrow.escrow.funds_released',
  ESCROW_DISPUTED: 'escrow.escrow.disputed',
  
  // Payment Domain
  PAYMENT_INITIATED: 'payment.payment.initiated',
  PAYMENT_COMPLETED: 'payment.payment.completed',
  PAYMENT_FAILED: 'payment.payment.failed',
  PAYMENT_REFUNDED: 'payment.payment.refunded',
  
  // Logistics Domain
  PACKAGE_CREATED: 'logistics.package.created',
  PACKAGE_PICKED_UP: 'logistics.package.picked_up',
  PACKAGE_IN_TRANSIT: 'logistics.package.in_transit',
  PACKAGE_DELIVERED: 'logistics.package.delivered',
  DELIVERY_CONFIRMED: 'logistics.delivery.confirmed',
  
  // Notification Domain
  NOTIFICATION_SENT: 'notification.notification.sent',
  NOTIFICATION_DELIVERED: 'notification.notification.delivered',
  NOTIFICATION_FAILED: 'notification.notification.failed'
} as const;

export type KafkaEventType = typeof KAFKA_EVENTS[keyof typeof KAFKA_EVENTS];
```

### Event Structure Standard

```typescript
export interface ServiceEvent<T = any> {
  // Event identification
  eventId: string;                    // Unique event identifier
  eventType: KafkaEventType;          // Event type from enum
  
  // Aggregate information
  aggregateId: string;                // ID of the entity that changed
  aggregateType: string;              // Type of entity (User, Order, etc.)
  aggregateVersion: number;           // Version for optimistic locking
  
  // Timing and correlation
  timestamp: Date;                    // When event occurred
  correlationId: string;              // Request correlation ID
  causationId?: string;               // ID of event that caused this one
  
  // Event data
  data: T;                           // Event-specific payload
  metadata?: Record<string, any>;     // Additional context
  
  // Service information
  source: string;                     // Service that published event
  schemaVersion: string;              // Event schema version
}
```

### Event Producer Pattern

```typescript
@Injectable()
export class KafkaEventPublisher {
  constructor(
    private readonly kafkaProducer: KafkaProducerService,
    private readonly logger: LoggerService
  ) {}

  async publishOrderCreated(
    order: Order, 
    correlationId: string,
    causationId?: string
  ): Promise<void> {
    const event: ServiceEvent<OrderCreatedData> = {
      eventId: generateEventId(),
      eventType: KAFKA_EVENTS.ORDER_CREATED,
      aggregateId: order.id,
      aggregateType: 'Order',
      aggregateVersion: order.version,
      timestamp: new Date(),
      correlationId,
      causationId,
      data: {
        orderId: order.id,
        buyerId: order.buyerId,
        totalAmount: order.totalAmount,
        currency: order.currency,
        items: order.items.map(item => ({
          announceId: item.announceId,
          sellerId: item.sellerId,
          quantity: item.quantity,
          unitPrice: item.unitPrice
        })),
        relayPointId: order.relayPointId,
        estimatedDelivery: order.estimatedDeliveryDate
      },
      metadata: {
        userAgent: 'escrow-sales-service',
        ipAddress: this.getClientIpAddress()
      },
      source: 'escrow-sales-service',
      schemaVersion: '1.0.0'
    };

    try {
      await this.kafkaProducer.send({
        topic: 'order-events',
        messages: [{
          key: order.id,
          value: JSON.stringify(event),
          headers: {
            eventType: event.eventType,
            correlationId: correlationId,
            source: event.source
          }
        }]
      });

      this.logger.info('Order created event published', {
        eventId: event.eventId,
        orderId: order.id,
        correlationId
      });

    } catch (error) {
      this.logger.error('Failed to publish order created event', error as Error, {
        orderId: order.id,
        correlationId
      });
      throw error;
    }
  }
}
```

### Event Consumer Pattern

```typescript
@Injectable()
export class OrderEventHandler {
  constructor(
    private readonly processOrderNotificationUseCase: ProcessOrderNotificationUseCase,
    private readonly updateInventoryUseCase: UpdateInventoryUseCase,
    private readonly logger: LoggerService
  ) {}

  @EventPattern(KAFKA_EVENTS.ORDER_CREATED)
  async handleOrderCreated(
    @Payload() message: KafkaMessage<ServiceEvent<OrderCreatedData>>,
    @Ctx() context: KafkaContext
  ): Promise<void> {
    const event = message.value;
    const logger = this.logger.child({ correlationId: event.correlationId });
    
    logger.info('Processing order created event', {
      eventId: event.eventId,
      orderId: event.aggregateId,
      eventType: event.eventType
    });

    try {
      // Process notifications (can run in parallel)
      const notificationPromise = this.processOrderNotificationUseCase.execute({
        orderId: event.data.orderId,
        buyerId: event.data.buyerId,
        totalAmount: event.data.totalAmount,
        correlationId: event.correlationId
      }, logger);

      // Update inventory for each item
      const inventoryPromises = event.data.items.map(item =>
        this.updateInventoryUseCase.execute({
          announceId: item.announceId,
          quantityReserved: item.quantity,
          orderId: event.data.orderId,
          correlationId: event.correlationId
        }, logger)
      );

      // Wait for all operations to complete
      const [notificationResult, ...inventoryResults] = await Promise.allSettled([
        notificationPromise,
        ...inventoryPromises
      ]);

      // Check for failures
      const failures = [notificationResult, ...inventoryResults]
        .filter(result => result.status === 'rejected');

      if (failures.length > 0) {
        logger.warn('Some operations failed while processing order created event', {
          eventId: event.eventId,
          orderId: event.data.orderId,
          failureCount: failures.length
        });
        // Implement compensation logic or dead letter queue
      }

      logger.info('Order created event processed successfully', {
        eventId: event.eventId,
        orderId: event.data.orderId
      });

    } catch (error) {
      logger.error('Error processing order created event', error as Error, {
        eventId: event.eventId,
        orderId: event.data.orderId
      });

      // Let Kafka handle retry based on configuration
      throw error;
    }
  }
}
```

### Event Ordering and Partitioning

```typescript
// Partition strategy for ordered processing
export class EventPartitionStrategy {
  static getPartitionKey(event: ServiceEvent): string {
    // Ensure events for the same aggregate are processed in order
    return event.aggregateId;
  }

  static getOrderingKey(event: ServiceEvent): string {
    // For events that need global ordering within an aggregate type
    return `${event.aggregateType}:${event.aggregateId}`;
  }
}

// Usage in producer
await this.kafkaProducer.send({
  topic: 'order-events',
  messages: [{
    key: EventPartitionStrategy.getPartitionKey(event),
    value: JSON.stringify(event),
    partition: this.calculatePartition(event.aggregateId)
  }]
});
```

---

## 🌐 HTTP/gRPC Request Patterns (Synchronous Integration)

### Request-Response Communication

**Use HTTP/gRPC For**:
- Data retrieval and queries
- Validation requests
- Critical path operations
- Strong consistency requirements
- Operations requiring immediate feedback

### Service Client Pattern

```typescript
// Abstract service client interface
export interface ServiceClient {
  get<T>(path: string, params?: any): Promise<T>;
  post<T>(path: string, data: any): Promise<T>;
  put<T>(path: string, data: any): Promise<T>;
  delete<T>(path: string): Promise<T>;
}

// Resilient HTTP client implementation
@Injectable()
export class ResilientHttpClient implements ServiceClient {
  constructor(
    private readonly httpService: HttpService,
    private readonly circuitBreaker: CircuitBreaker,
    private readonly logger: LoggerService
  ) {}

  async get<T>(path: string, params?: any): Promise<T> {
    return this.circuitBreaker.execute(async () => {
      const startTime = Date.now();
      
      try {
        const response = await this.httpService.axiosRef.get<T>(path, {
          params,
          timeout: 5000,
          headers: {
            'x-correlation-id': this.logger.getCorrelationId(),
            'x-service-client': 'escrow-sales-service'
          }
        });

        const duration = Date.now() - startTime;
        this.logger.debug('HTTP GET request successful', {
          path,
          duration,
          statusCode: response.status
        });

        return response.data;

      } catch (error) {
        const duration = Date.now() - startTime;
        this.logger.error('HTTP GET request failed', error as Error, {
          path,
          duration,
          params
        });
        throw error;
      }
    });
  }
}
```

### Service-Specific Client Interfaces

```typescript
// Announcements Service Client
export interface AnnouncementsServiceClient {
  getAnnouncement(announceId: string): Promise<AnnouncementDetails>;
  getAnnouncements(announceIds: string[]): Promise<AnnouncementDetails[]>;
  validateAnnouncementOwnership(announceId: string, sellerId: string): Promise<boolean>;
  checkAnnouncementAvailability(announceId: string, quantity: number): Promise<AvailabilityResult>;
  reserveAnnouncementStock(announceId: string, quantity: number, orderId: string): Promise<ReservationResult>;
}

// Users Service Client
export interface UsersServiceClient {
  getUser(userId: string): Promise<UserDetails>;
  getUsers(userIds: string[]): Promise<UserDetails[]>;
  validateUserRole(userId: string, requiredRole: UserRole): Promise<boolean>;
  getUserPreferences(userId: string): Promise<UserPreferences>;
}

// Payments Service Client
export interface PaymentsServiceClient {
  createPaymentRequest(data: CreatePaymentRequestData): Promise<PaymentRequestResponse>;
  verifyPayment(paymentId: string): Promise<PaymentVerificationResult>;
  processSellerPayout(data: SellerPayoutData): Promise<PayoutResponse>;
  getPaymentStatus(paymentId: string): Promise<PaymentStatus>;
}

// Logistics Service Client
export interface LogisticsServiceClient {
  createPackage(data: CreatePackageData): Promise<PackageResponse>;
  getRelayPoints(city: string, region: string): Promise<RelayPoint[]>;
  calculateShippingCost(origin: Location, destination: Location, packageDetails: PackageDetails): Promise<ShippingCost>;
  trackPackage(packageId: string): Promise<TrackingInfo>;
}
```

### Service Client Implementation Example

```typescript
@Injectable()
export class AnnouncementsServiceClientImpl implements AnnouncementsServiceClient {
  constructor(
    @Inject('ANNOUNCEMENTS_SERVICE_HTTP_CLIENT') private readonly httpClient: ServiceClient,
    private readonly logger: LoggerService
  ) {}

  async getAnnouncement(announceId: string): Promise<AnnouncementDetails> {
    this.logger.debug('Fetching announcement details', { announceId });
    
    try {
      const announcement = await this.httpClient.get<AnnouncementDetails>(
        `/announcements/${announceId}`
      );

      this.logger.info('Announcement details retrieved successfully', {
        announceId,
        title: announcement.title,
        sellerId: announcement.sellerId
      });

      return announcement;

    } catch (error) {
      if (error.response?.status === 404) {
        this.logger.warn('Announcement not found', { announceId });
        throw new AnnouncementNotFoundError(`Announcement ${announceId} not found`);
      }

      this.logger.error('Failed to retrieve announcement details', error as Error, {
        announceId
      });
      throw new ServiceCommunicationError('Failed to retrieve announcement details');
    }
  }

  async checkAnnouncementAvailability(
    announceId: string, 
    quantity: number
  ): Promise<AvailabilityResult> {
    this.logger.debug('Checking announcement availability', { announceId, quantity });

    const result = await this.httpClient.post<AvailabilityResult>(
      '/announcements/check-availability',
      { announceId, quantity }
    );

    this.logger.info('Announcement availability checked', {
      announceId,
      quantity,
      available: result.available,
      availableQuantity: result.availableQuantity
    });

    return result;
  }
}
```

### Circuit Breaker Pattern

```typescript
@Injectable()
export class CircuitBreakerService {
  private readonly breakers = new Map<string, CircuitBreaker>();

  getCircuitBreaker(serviceName: string): CircuitBreaker {
    if (!this.breakers.has(serviceName)) {
      const breaker = new CircuitBreaker(this.createBreakerOptions(serviceName));
      this.breakers.set(serviceName, breaker);
    }
    return this.breakers.get(serviceName)!;
  }

  private createBreakerOptions(serviceName: string): CircuitBreakerOptions {
    return {
      timeout: 5000,                    // 5 second timeout
      errorThresholdPercentage: 50,     // Open circuit at 50% error rate
      resetTimeout: 30000,              // Try again after 30 seconds
      rollingCountTimeout: 10000,       // 10 second rolling window
      rollingCountBuckets: 10,          // 10 buckets in rolling window
      name: serviceName,
      fallback: () => this.createFallbackResponse(serviceName)
    };
  }

  private createFallbackResponse(serviceName: string): any {
    this.logger.warn(`Circuit breaker fallback triggered for ${serviceName}`);
    throw new ServiceUnavailableError(`${serviceName} is currently unavailable`);
  }
}
```

---

## 🔗 Data Consistency Strategies

### Eventual Consistency Patterns

#### Saga Pattern for Distributed Transactions

```typescript
// Order creation saga orchestrator
@Injectable()
export class CreateOrderSagaOrchestrator {
  constructor(
    private readonly sagaManager: SagaManager,
    private readonly logger: LoggerService
  ) {}

  async executeCreateOrderSaga(command: CreateOrderSagaCommand): Promise<SagaResult> {
    const sagaId = generateSagaId();
    const saga = new CreateOrderSaga(sagaId, command);

    try {
      // Step 1: Reserve inventory
      await saga.execute(new ReserveInventoryStep(command.items));
      
      // Step 2: Create payment request
      await saga.execute(new CreatePaymentRequestStep(command.paymentData));
      
      // Step 3: Create escrow
      await saga.execute(new CreateEscrowStep(command.escrowData));
      
      // Step 4: Create order
      await saga.execute(new CreateOrderStep(command.orderData));
      
      // Step 5: Notify stakeholders
      await saga.execute(new NotifyStakeholdersStep(command.notificationData));

      await this.sagaManager.markCompleted(sagaId);
      return SagaResult.success(saga.getResult());

    } catch (error) {
      this.logger.error('Saga execution failed, starting compensation', error as Error, {
        sagaId,
        orderId: command.orderData.orderId
      });

      await this.compensate(saga);
      return SagaResult.failure(error.message);
    }
  }

  private async compensate(saga: CreateOrderSaga): Promise<void> {
    // Execute compensation actions in reverse order
    const compensationSteps = saga.getCompensationSteps().reverse();
    
    for (const step of compensationSteps) {
      try {
        await step.compensate();
      } catch (compensationError) {
        this.logger.error('Compensation step failed', compensationError as Error, {
          sagaId: saga.id,
          stepName: step.name
        });
        // Continue with other compensation steps
      }
    }
  }
}
```

#### Event Sourcing for Audit Trail

```typescript
// Event store for complete audit trail
@Injectable()
export class EventStore {
  constructor(
    private readonly eventRepository: EventRepository,
    private readonly eventBus: EventBus,
    private readonly logger: LoggerService
  ) {}

  async appendEvents(
    aggregateId: string,
    expectedVersion: number,
    events: DomainEvent[]
  ): Promise<void> {
    const eventRecords = events.map((event, index) => ({
      aggregateId,
      eventType: event.constructor.name,
      eventData: JSON.stringify(event),
      version: expectedVersion + index + 1,
      timestamp: new Date(),
      correlationId: event.correlationId
    }));

    try {
      await this.eventRepository.saveEvents(eventRecords);
      
      // Publish events to event bus for projections and read models
      for (const event of events) {
        await this.eventBus.publish(event);
      }

    } catch (error) {
      if (error instanceof ConcurrencyError) {
        throw new OptimisticLockingError('Aggregate was modified by another process');
      }
      throw error;
    }
  }

  async getEventsForAggregate(aggregateId: string, fromVersion?: number): Promise<DomainEvent[]> {
    const eventRecords = await this.eventRepository.getEventsForAggregate(
      aggregateId,
      fromVersion
    );

    return eventRecords.map(record => 
      this.deserializeEvent(record.eventType, record.eventData)
    );
  }
}
```

### Compensation Patterns

```typescript
// Compensation action interface
export interface CompensationAction {
  execute(): Promise<void>;
  canCompensate(): boolean;
  getDescription(): string;
}

// Example compensation implementations
export class ReleaseInventoryCompensation implements CompensationAction {
  constructor(
    private readonly inventoryService: InventoryService,
    private readonly reservationId: string,
    private readonly announceId: string,
    private readonly quantity: number
  ) {}

  async execute(): Promise<void> {
    await this.inventoryService.releaseReservation(
      this.reservationId,
      this.announceId,
      this.quantity
    );
  }

  canCompensate(): boolean {
    return true; // Inventory release is always possible
  }

  getDescription(): string {
    return `Release ${this.quantity} items for announcement ${this.announceId}`;
  }
}

export class CancelPaymentRequestCompensation implements CompensationAction {
  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly paymentRequestId: string
  ) {}

  async execute(): Promise<void> {
    const status = await this.paymentsService.getPaymentStatus(this.paymentRequestId);
    
    if (status === PaymentStatus.PENDING) {
      await this.paymentsService.cancelPaymentRequest(this.paymentRequestId);
    } else if (status === PaymentStatus.COMPLETED) {
      await this.paymentsService.refundPayment(this.paymentRequestId);
    }
  }

  canCompensate(): boolean {
    // Can compensate if payment is pending or completed
    return true;
  }

  getDescription(): string {
    return `Cancel or refund payment request ${this.paymentRequestId}`;
  }
}
```

---

## 🔧 Error Handling Across Service Boundaries

### Standardized Error Responses

```typescript
// Standardized error structure for HTTP responses
export interface ServiceErrorResponse {
  error: {
    code: string;
    message: string;
    details?: any;
    timestamp: string;
    correlationId: string;
    service: string;
  };
}

// Error mapping for cross-service communication
export class ServiceErrorMapper {
  static mapToServiceError(error: any, serviceName: string): ServiceErrorResponse {
    const correlationId = getCurrentCorrelationId();
    
    if (error instanceof DomainError) {
      return {
        error: {
          code: 'BUSINESS_RULE_VIOLATION',
          message: error.message,
          timestamp: new Date().toISOString(),
          correlationId,
          service: serviceName
        }
      };
    }

    if (error instanceof ValidationError) {
      return {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Input validation failed',
          details: error.validationErrors,
          timestamp: new Date().toISOString(),
          correlationId,
          service: serviceName
        }
      };
    }

    // Technical errors
    return {
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred',
        timestamp: new Date().toISOString(),
        correlationId,
        service: serviceName
      }
    };
  }
}
```

### Retry and Resilience Patterns

```typescript
// Exponential backoff retry strategy
export class RetryStrategy {
  static async executeWithRetry<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    baseDelay: number = 1000
  ): Promise<T> {
    let lastError: Error;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;

        if (attempt === maxRetries) {
          throw lastError;
        }

        if (!this.isRetryableError(error)) {
          throw error;
        }

        const delay = baseDelay * Math.pow(2, attempt);
        await this.sleep(delay);
      }
    }

    throw lastError!;
  }

  private static isRetryableError(error: any): boolean {
    // Retry on network errors, timeouts, and 5xx HTTP status codes
    return (
      error.code === 'ECONNRESET' ||
      error.code === 'ECONNREFUSED' ||
      error.code === 'ETIMEDOUT' ||
      (error.response && error.response.status >= 500)
    );
  }

  private static sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
```

### Timeout and Deadline Management

```typescript
// Request timeout management
export class TimeoutManager {
  static async withTimeout<T>(
    operation: Promise<T>,
    timeoutMs: number,
    operation名: string
  ): Promise<T> {
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(new TimeoutError(`Operation ${operation名} timed out after ${timeoutMs}ms`));
      }, timeoutMs);
    });

    return Promise.race([operation, timeoutPromise]);
  }

  static createDeadlineContext(deadlineMs: number): DeadlineContext {
    const startTime = Date.now();
    
    return {
      getRemainingTime(): number {
        return Math.max(0, deadlineMs - (Date.now() - startTime));
      },
      
      isExpired(): boolean {
        return this.getRemainingTime() === 0;
      },
      
      checkDeadline(): void {
        if (this.isExpired()) {
          throw new DeadlineExceededError('Request deadline exceeded');
        }
      }
    };
  }
}
```

---

## 🔍 Service Discovery and Load Balancing

### Consul Integration Pattern

```typescript
// Service registration with Consul
@Injectable()
export class ServiceRegistration {
  constructor(
    private readonly consulClient: ConsulClient,
    private readonly configService: ConfigService,
    private readonly logger: LoggerService
  ) {}

  async registerService(): Promise<void> {
    const serviceConfig = {
      id: `${this.configService.get('SERVICE_NAME')}-${generateInstanceId()}`,
      name: this.configService.get('SERVICE_NAME'),
      address: this.configService.get('SERVICE_HOST'),
      port: this.configService.get('SERVICE_PORT'),
      tags: [
        'api',
        'microservice',
        this.configService.get('NODE_ENV')
      ],
      check: {
        http: `http://${this.configService.get('SERVICE_HOST')}:${this.configService.get('SERVICE_PORT')}/health`,
        interval: '10s',
        timeout: '5s',
        deregisterCriticalServiceAfter: '1m'
      }
    };

    try {
      await this.consulClient.agent.service.register(serviceConfig);
      this.logger.info('Service registered with Consul', {
        serviceId: serviceConfig.id,
        serviceName: serviceConfig.name
      });
    } catch (error) {
      this.logger.error('Failed to register service with Consul', error as Error);
      throw error;
    }
  }

  async deregisterService(): Promise<void> {
    const serviceId = this.getServiceId();
    
    try {
      await this.consulClient.agent.service.deregister(serviceId);
      this.logger.info('Service deregistered from Consul', { serviceId });
    } catch (error) {
      this.logger.error('Failed to deregister service from Consul', error as Error);
    }
  }
}
```

### Service Discovery Client

```typescript
// Service discovery and load balancing
@Injectable()
export class ServiceDiscoveryClient {
  constructor(
    private readonly consulClient: ConsulClient,
    private readonly logger: LoggerService
  ) {}

  async discoverService(serviceName: string): Promise<ServiceInstance[]> {
    try {
      const services = await this.consulClient.health.service({
        service: serviceName,
        passing: true
      });

      const instances = services[1].map(service => ({
        id: service.Service.ID,
        address: service.Service.Address,
        port: service.Service.Port,
        tags: service.Service.Tags,
        health: service.Checks.every(check => check.Status === 'passing') ? 'healthy' : 'unhealthy'
      }));

      this.logger.debug('Discovered service instances', {
        serviceName,
        instanceCount: instances.length
      });

      return instances.filter(instance => instance.health === 'healthy');

    } catch (error) {
      this.logger.error('Service discovery failed', error as Error, { serviceName });
      throw new ServiceDiscoveryError(`Failed to discover ${serviceName}`);
    }
  }

  selectInstance(instances: ServiceInstance[], strategy: LoadBalancingStrategy = 'round_robin'): ServiceInstance {
    if (instances.length === 0) {
      throw new NoHealthyInstancesError('No healthy service instances available');
    }

    switch (strategy) {
      case 'round_robin':
        return this.roundRobinSelection(instances);
      case 'random':
        return instances[Math.floor(Math.random() * instances.length)];
      case 'least_connections':
        return this.leastConnectionsSelection(instances);
      default:
        return instances[0];
    }
  }
}
```

---

## 📊 Monitoring and Observability Patterns

### Distributed Tracing with Correlation IDs

```typescript
// Correlation ID management
export class CorrelationIdManager {
  private static readonly CORRELATION_ID_HEADER = 'x-correlation-id';
  private static correlationIdStorage = new AsyncLocalStorage<string>();

  static generateCorrelationId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  static setCorrelationId(correlationId: string): void {
    this.correlationIdStorage.enterWith(correlationId);
  }

  static getCorrelationId(): string | undefined {
    return this.correlationIdStorage.getStore();
  }

  static withCorrelationId<T>(correlationId: string, fn: () => T): T {
    return this.correlationIdStorage.run(correlationId, fn);
  }
}

// HTTP interceptor for correlation ID propagation
@Injectable()
export class CorrelationIdInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();
    
    let correlationId = request.headers['x-correlation-id'];
    
    if (!correlationId) {
      correlationId = CorrelationIdManager.generateCorrelationId();
    }

    CorrelationIdManager.setCorrelationId(correlationId);
    response.setHeader('x-correlation-id', correlationId);

    return next.handle();
  }
}
```

### Cross-Service Request Tracing

```typescript
// Request tracing across service boundaries
@Injectable()
export class RequestTracer {
  constructor(private readonly logger: LoggerService) {}

  traceHttpRequest(
    method: string,
    url: string,
    requestData?: any,
    responseData?: any,
    duration?: number,
    statusCode?: number
  ): void {
    const correlationId = CorrelationIdManager.getCorrelationId();
    
    this.logger.info('HTTP request traced', {
      correlationId,
      method,
      url,
      duration,
      statusCode,
      requestSize: requestData ? JSON.stringify(requestData).length : 0,
      responseSize: responseData ? JSON.stringify(responseData).length : 0
    });
  }

  traceKafkaEvent(
    eventType: string,
    aggregateId: string,
    eventData: any,
    processingDuration?: number,
    success: boolean = true
  ): void {
    const correlationId = CorrelationIdManager.getCorrelationId();
    
    this.logger.info('Kafka event traced', {
      correlationId,
      eventType,
      aggregateId,
      processingDuration,
      success,
      eventSize: JSON.stringify(eventData).length
    });
  }
}
```

### Service Health Monitoring

```typescript
// Comprehensive health check
@Injectable()
export class HealthCheckService {
  constructor(
    private readonly databaseHealth: DatabaseHealthChecker,
    private readonly kafkaHealth: KafkaHealthChecker,
    private readonly externalServiceHealth: ExternalServiceHealthChecker,
    private readonly logger: LoggerService
  ) {}

  async getDetailedHealth(): Promise<DetailedHealthResponse> {
    const startTime = Date.now();
    
    const healthChecks = await Promise.allSettled([
      this.databaseHealth.check(),
      this.kafkaHealth.check(),
      this.externalServiceHealth.checkAll()
    ]);

    const [databaseResult, kafkaResult, externalServicesResult] = healthChecks;

    const health: DetailedHealthResponse = {
      status: this.calculateOverallStatus(healthChecks),
      timestamp: new Date().toISOString(),
      duration: Date.now() - startTime,
      service: process.env.SERVICE_NAME || 'unknown',
      version: process.env.SERVICE_VERSION || '1.0.0',
      checks: {
        database: this.mapHealthResult(databaseResult),
        kafka: this.mapHealthResult(kafkaResult),
        externalServices: this.mapHealthResult(externalServicesResult)
      }
    };

    this.logger.debug('Health check completed', {
      status: health.status,
      duration: health.duration
    });

    return health;
  }

  private calculateOverallStatus(results: PromiseSettledResult<any>[]): 'healthy' | 'degraded' | 'unhealthy' {
    const failures = results.filter(result => result.status === 'rejected').length;
    
    if (failures === 0) return 'healthy';
    if (failures < results.length) return 'degraded';
    return 'unhealthy';
  }
}
```

---

## 🚀 Evolution and Migration Patterns

### API Versioning Strategy

```typescript
// API versioning for backward compatibility
@Controller({
  path: 'orders',
  version: ['1', '2']
})
export class OrdersController {
  @Get(':id')
  @Version('1')
  async getOrderV1(@Param('id') id: string): Promise<OrderResponseV1> {
    const result = await this.getOrderUseCase.execute(new GetOrderQuery(id));
    return this.mapToV1Response(result.value);
  }

  @Get(':id')
  @Version('2')
  async getOrderV2(@Param('id') id: string): Promise<OrderResponseV2> {
    const result = await this.getOrderUseCase.execute(new GetOrderQuery(id));
    return this.mapToV2Response(result.value);
  }
}
```

### Event Schema Evolution

```typescript
// Event schema versioning
export interface VersionedEvent {
  schemaVersion: string;
  eventType: string;
  data: any;
}

export class EventSchemaManager {
  private readonly migrators = new Map<string, EventMigrator[]>();

  registerMigrator(fromVersion: string, toVersion: string, migrator: EventMigrator): void {
    const key = `${fromVersion}-${toVersion}`;
    const existing = this.migrators.get(key) || [];
    existing.push(migrator);
    this.migrators.set(key, existing);
  }

  migrateEvent(event: VersionedEvent, targetVersion: string): VersionedEvent {
    if (event.schemaVersion === targetVersion) {
      return event;
    }

    const migrationPath = this.findMigrationPath(event.schemaVersion, targetVersion);
    
    return migrationPath.reduce((currentEvent, migrator) => 
      migrator.migrate(currentEvent), event
    );
  }
}
```

---

## Integration Testing Patterns

### Contract Testing

```typescript
// Consumer-driven contract testing
describe('AnnouncementsServiceClient', () => {
  let pact: Pact;
  let client: AnnouncementsServiceClient;

  beforeAll(async () => {
    pact = new Pact({
      consumer: 'escrow-sales-service',
      provider: 'announcements-service',
      port: 1234,
      log: path.resolve(process.cwd(), 'logs', 'pact.log'),
      dir: path.resolve(process.cwd(), 'pacts'),
      logLevel: 'INFO'
    });

    await pact.setup();
  });

  afterAll(() => pact.finalize());

  it('should get announcement details', async () => {
    const expectedAnnouncement = {
      id: 'announce-123',
      title: 'Test Product',
      price: 50000,
      sellerId: 'seller-456'
    };

    await pact.addInteraction({
      state: 'announcement announce-123 exists',
      uponReceiving: 'a request for announcement details',
      withRequest: {
        method: 'GET',
        path: '/announcements/announce-123',
        headers: {
          'x-correlation-id': like('correlation-123')
        }
      },
      willRespondWith: {
        status: 200,
        headers: {
          'Content-Type': 'application/json'
        },
        body: expectedAnnouncement
      }
    });

    const result = await client.getAnnouncement('announce-123');
    expect(result).toEqual(expectedAnnouncement);
  });
});
```

### Integration Test Scenarios

```typescript
// End-to-end integration testing
describe('Order Creation Integration', () => {
  let app: INestApplication;
  let kafkaTestContainer: KafkaTestContainer;
  let databaseTestContainer: DatabaseTestContainer;

  beforeAll(async () => {
    // Start test containers
    kafkaTestContainer = await KafkaTestContainer.start();
    databaseTestContainer = await DatabaseTestContainer.start();

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
      providers: [
        {
          provide: 'DATABASE_URL',
          useValue: databaseTestContainer.getConnectionString()
        },
        {
          provide: 'KAFKA_BROKERS',
          useValue: kafkaTestContainer.getBrokers()
        }
      ]
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('should create order and trigger all downstream events', async () => {
    // Arrange
    const createOrderRequest = {
      buyerId: 'buyer-123',
      items: [
        {
          announceId: 'announce-456',
          quantity: 1,
          unitPrice: 50000
        }
      ],
      relayPointId: 'relay-789'
    };

    // Mock external service responses
    const announcementServiceMock = nock('http://announcements-service')
      .get('/announcements/announce-456')
      .reply(200, {
        id: 'announce-456',
        title: 'Test Product',
        price: 50000,
        sellerId: 'seller-789'
      });

    // Act
    const response = await request(app.getHttpServer())
      .post('/orders')
      .send(createOrderRequest)
      .expect(201);

    // Assert
    expect(response.body.orderId).toBeDefined();
    
    // Verify downstream events were published
    const kafkaEvents = await kafkaTestContainer.getPublishedEvents('order-events');
    expect(kafkaEvents).toContainEqual(
      expect.objectContaining({
        eventType: 'order.order.created',
        data: expect.objectContaining({
          orderId: response.body.orderId
        })
      })
    );

    announcementServiceMock.done();
  });
});
```

---

## Summary

These integration patterns provide a comprehensive foundation for building resilient, observable, and maintainable microservices communication. Key takeaways:

1. **Hybrid Communication**: Use Kafka for events, HTTP/gRPC for requests
2. **Standardized Patterns**: Consistent error handling, logging, and monitoring
3. **Resilience**: Circuit breakers, retries, and graceful degradation
4. **Observability**: Correlation IDs, distributed tracing, and comprehensive health checks
5. **Evolution Support**: Versioning strategies and migration patterns

These patterns ensure that the LeBonPlan microservices can scale, evolve, and maintain high availability while providing excellent developer experience and operational visibility.

---

**Status**: Integration patterns validated through production implementation
**Last Updated**: 2025-06-20
**Next Review**: Quarterly review after service integrations are complete