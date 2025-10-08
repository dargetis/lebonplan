# Service-Specific Implementation Guides - LeBonPlan Microservices

## Document Purpose

This document provides detailed implementation guidance for each microservice in the LeBonPlan platform, based on validated architectural patterns and business requirements. Each service section includes specific technologies, integration patterns, and implementation notes extracted from meeting notes and architectural decisions.

## Service Overview

### Architecture Reference Context
- **Reference Implementation**: Escrow Sales Service (Clean Architecture + DDD)
- **Legacy Services**: Users, Announcements, Notifications (do NOT use as patterns)
- **Communication**: Kafka events + HTTP/gRPC requests
- **Authentication**: DVerify system (not standard JWT)

---

## 🧑‍💼 Users Service Implementation

### Technology Stack
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Authentication**: DVerify integration (custom system)
- **Communication**: HTTP endpoints + Kafka events

### Core Responsibilities
- User registration and profile management
- DVerify authentication integration
- Role-based access control (RBAC)
- User session management
- Profile data and preferences

### Authentication Architecture (DVerify Integration)

#### DVerify System Overview
- **Not Standard JWT**: Custom authentication system
- **Shared Package**: @lebonplan/shared-auth
- **Pattern**: Guard-based authentication at controller level
- **Session Management**: Secure session handling with DVerify

#### Implementation Pattern
```typescript
// DVerify integration via shared package
import { DVerifyGuard, DVerifyUser } from '@lebonplan/shared-auth';

@Controller('users')
@UseGuards(DVerifyGuard)
export class UsersController {
  @Get('profile')
  @ApiOperation({ summary: 'Get user profile' })
  async getProfile(@DVerifyUser() user: AuthenticatedUser): Promise<UserProfileResponse> {
    const result = await this.getUserProfileUseCase.execute(
      new GetUserProfileQuery(user.id)
    );
    
    if (result.isFailure) {
      throw new NotFoundException(result.error);
    }
    
    return result.value;
  }
}
```

### Key Business Rules
- User role management (buyer, seller, admin)
- Profile verification requirements
- Account suspension and reactivation
- Privacy settings and data protection

### Integration Events
```typescript
export const USER_EVENTS = {
  USER_REGISTERED: 'user.registered',
  USER_VERIFIED: 'user.verified',
  USER_PROFILE_UPDATED: 'user.profile.updated',
  USER_ROLE_CHANGED: 'user.role.changed',
  USER_SUSPENDED: 'user.suspended',
  USER_REACTIVATED: 'user.reactivated'
} as const;
```

### Data Model Considerations
```typescript
// Core user entity
export class User {
  constructor(
    public readonly id: string,
    public readonly email: string,
    public readonly phone: string,
    private _role: UserRole,
    private _status: UserStatus,
    public readonly profile: UserProfile,
    public readonly createdAt: Date
  ) {
    this.validateBusinessRules();
  }

  // Business rules
  public canSellItems(): boolean {
    return this._role === UserRole.SELLER && this._status === UserStatus.ACTIVE;
  }

  public canMakePurchases(): boolean {
    return this._status === UserStatus.ACTIVE;
  }

  // Role management
  public promoteToSeller(): void {
    if (!this.canBePromotedToSeller()) {
      throw new BusinessRuleViolationError('User cannot be promoted to seller');
    }
    this._role = UserRole.SELLER;
  }
}
```

### Implementation Notes
- Implement proper password hashing and security
- Handle DVerify token validation and refresh
- Implement audit logging for sensitive operations
- Consider GDPR compliance for user data

---

## 📢 Announcements Service Implementation

### Technology Stack
- **Database**: MongoDB with Mongoose
- **Search Engine**: Elasticsearch integration
- **File Storage**: MinIO for images/attachments
- **Communication**: HTTP endpoints + Kafka events

### Core Responsibilities
- Product listing management
- Category hierarchy and organization
- Advanced search with Elasticsearch
- Image and media handling
- Content moderation and approval

### MongoDB Schema Design
```typescript
// Announcement document structure
export interface AnnouncementDocument {
  _id: string;
  title: string;
  description: string;
  price: number;
  currency: string;
  sellerId: string;
  categoryId: string;
  subCategoryId?: string;
  location: {
    city: string;
    region: string;
    coordinates?: [number, number]; // [longitude, latitude]
  };
  images: AnnouncementImage[];
  status: AnnouncementStatus;
  tags: string[];
  metadata: {
    views: number;
    favorites: number;
    promoted: boolean;
    promotionExpiresAt?: Date;
  };
  createdAt: Date;
  updatedAt: Date;
  expiresAt: Date;
}
```

### Elasticsearch Integration
```typescript
// Search optimization patterns
export class AnnouncementSearchService {
  async searchAnnouncements(query: SearchAnnouncementsQuery): Promise<SearchResult> {
    const searchParams = {
      index: 'announcements',
      body: {
        query: {
          bool: {
            must: this.buildMustClauses(query),
            filter: this.buildFilterClauses(query),
            should: this.buildShouldClauses(query)
          }
        },
        sort: this.buildSortClauses(query.sort),
        from: query.offset || 0,
        size: query.limit || 20,
        aggs: this.buildAggregations()
      }
    };

    const response = await this.elasticsearchService.search(searchParams);
    return this.mapToSearchResult(response);
  }
}
```

### Search Parameters (From Meeting Notes)
Based on meeting requirements, implement comprehensive search:
```typescript
export interface SearchAnnouncementsQuery {
  // Text search
  search?: string;                    // Full-text search
  
  // Filters
  sellerId?: string;                  // Filter by seller
  categoryId?: string;                // Filter by category
  promotionId?: string;               // Filter promoted items
  recommended?: boolean;              // Show recommended items
  
  // Price filtering
  price?: number;                     // Exact price match
  priceMin?: number;                  // Minimum price
  priceMax?: number;                  // Maximum price
  
  // Pagination and sorting
  limit?: number;                     // Results per page
  offset?: number;                    // Page offset
  sort?: 'price' | 'date' | 'popularity'; // Sort criteria
  order?: 'asc' | 'desc';           // Sort order
}
```

### Category Management
```typescript
export class Category {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly slug: string,
    public readonly parentId: string | null,
    public readonly level: number,
    public readonly metadata: CategoryMetadata,
    public readonly isActive: boolean = true
  ) {}

  // Hierarchical navigation
  get isRootCategory(): boolean {
    return this.parentId === null;
  }

  get isSubCategory(): boolean {
    return this.parentId !== null;
  }
}
```

### Integration Events
```typescript
export const ANNOUNCEMENT_EVENTS = {
  ANNOUNCEMENT_CREATED: 'announcement.created',
  ANNOUNCEMENT_UPDATED: 'announcement.updated',
  ANNOUNCEMENT_DELETED: 'announcement.deleted',
  ANNOUNCEMENT_PROMOTED: 'announcement.promoted',
  ANNOUNCEMENT_EXPIRED: 'announcement.expired',
  ANNOUNCEMENT_VIEWED: 'announcement.viewed',
  ANNOUNCEMENT_FAVORITED: 'announcement.favorited'
} as const;
```

### Implementation Notes
- Remove /search endpoint and integrate search into main listing endpoint
- Implement image optimization and CDN integration
- Consider implementing recommendation engine
- Handle content moderation workflows
- Implement analytics for search queries and user behavior

---

## 📧 Notifications Service Implementation

### Technology Stack
- **Database**: PostgreSQL with Prisma
- **Communication Channels**: Email, SMS, Push notifications
- **Templates**: Template engine for message formatting
- **Queue**: Background job processing for delivery

### Core Responsibilities
- Multi-channel notification delivery
- Template management and personalization
- Delivery tracking and retry logic
- User notification preferences
- Notification history and audit

### Template Management System
```typescript
export class NotificationTemplate {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly type: NotificationType,
    public readonly channels: NotificationChannel[],
    public readonly templates: TemplateContent,
    public readonly variables: TemplateVariable[],
    public readonly isActive: boolean = true
  ) {}

  public render(data: Record<string, any>): RenderedTemplate {
    return {
      email: this.renderTemplate(this.templates.email, data),
      sms: this.renderTemplate(this.templates.sms, data),
      push: this.renderTemplate(this.templates.push, data)
    };
  }
}
```

### Multi-Channel Delivery Pattern
```typescript
@Injectable()
export class SendNotificationUseCase {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY) private readonly repository: NotificationRepository,
    private readonly emailService: EmailService,
    private readonly smsService: SmsService,
    private readonly pushService: PushNotificationService,
    private readonly templateService: TemplateService,
    private readonly kafkaProducer: KafkaProducerService,
    private readonly logger: LoggerService
  ) {}

  async execute(command: SendNotificationCommand): Promise<Result<SendNotificationResponse>> {
    const template = await this.templateService.getTemplate(command.templateId);
    const renderedContent = template.render(command.data);
    
    // Create notification record
    const notification = Notification.create({
      recipientId: command.recipientId,
      templateId: command.templateId,
      channels: command.channels,
      content: renderedContent,
      priority: command.priority
    });

    const savedNotification = await this.repository.save(notification);

    // Send via each channel
    const deliveryResults = await Promise.allSettled([
      this.sendEmail(savedNotification, renderedContent.email),
      this.sendSms(savedNotification, renderedContent.sms),
      this.sendPush(savedNotification, renderedContent.push)
    ]);

    // Update delivery status
    await this.updateDeliveryStatus(savedNotification.id, deliveryResults);

    return Result.success({
      notificationId: savedNotification.id,
      deliveryResults: this.mapDeliveryResults(deliveryResults)
    });
  }
}
```

### Common Notification Triggers
```typescript
export const NOTIFICATION_TRIGGERS = {
  // User management
  USER_REGISTERED: 'user.registered',
  USER_VERIFIED: 'user.verified',
  PASSWORD_RESET: 'password.reset',
  
  // Announcements
  ANNOUNCEMENT_CREATED: 'announcement.created',
  ANNOUNCEMENT_EXPIRED_SOON: 'announcement.expiring',
  
  // Negotiations
  NEGOTIATION_STARTED: 'negotiation.started',
  NEGOTIATION_MESSAGE_RECEIVED: 'negotiation.message.received',
  NEGOTIATION_ACCEPTED: 'negotiation.accepted',
  NEGOTIATION_REJECTED: 'negotiation.rejected',
  
  // Orders and payments
  ORDER_CREATED: 'order.created',
  PAYMENT_RECEIVED: 'payment.received',
  PAYMENT_FAILED: 'payment.failed',
  
  // Logistics
  PACKAGE_SHIPPED: 'package.shipped',
  PACKAGE_DELIVERED: 'package.delivered',
  
  // System
  SYSTEM_MAINTENANCE: 'system.maintenance'
} as const;
```

### User Preferences Management
```typescript
export class NotificationPreferences {
  constructor(
    public readonly userId: string,
    private _emailEnabled: boolean,
    private _smsEnabled: boolean,
    private _pushEnabled: boolean,
    private _categories: PreferenceCategory[]
  ) {}

  public shouldSendNotification(
    type: NotificationType, 
    channel: NotificationChannel
  ): boolean {
    if (!this.isChannelEnabled(channel)) return false;
    return this.isCategoryEnabled(type);
  }

  private isChannelEnabled(channel: NotificationChannel): boolean {
    switch (channel) {
      case NotificationChannel.EMAIL: return this._emailEnabled;
      case NotificationChannel.SMS: return this._smsEnabled;
      case NotificationChannel.PUSH: return this._pushEnabled;
      default: return false;
    }
  }
}
```

### Implementation Notes
- Implement retry logic for failed deliveries
- Consider rate limiting for SMS and email
- Implement delivery tracking and analytics
- Handle unsubscribe and preference management
- Consider implementing notification batching for efficiency

---

## 💳 Payments Service Implementation

### Technology Stack
- **Database**: PostgreSQL with Prisma
- **Payment Gateways**: Multiple provider integration
- **Security**: PCI compliance considerations
- **Communication**: HTTP endpoints + Kafka events

### Core Responsibilities
- Payment processing and gateway integration
- Transaction management and reconciliation
- Payment method management
- Financial reporting and analytics
- Fraud detection and prevention

### Payment Gateway Integration (From Meeting Notes)
Based on analysis from meeting notes, integrate PayNote Africa:
```typescript
// Payment service interface
export interface PaymentGatewayService {
  createPaymentRequest(data: CreatePaymentRequestData): Promise<PaymentRequestResponse>;
  verifyPayment(paymentId: string): Promise<PaymentVerificationResult>;
  processRefund(refundData: RefundRequestData): Promise<RefundResponse>;
  getTransactionStatus(transactionId: string): Promise<TransactionStatus>;
}

// PayNote Africa implementation
@Injectable()
export class PayNoteAfricaService implements PaymentGatewayService {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly logger: LoggerService
  ) {}

  async createPaymentRequest(data: CreatePaymentRequestData): Promise<PaymentRequestResponse> {
    const paymentRequest = {
      amount: data.amount,
      currency: data.currency || 'XAF',
      reference: data.orderReference,
      customerPhone: data.customerPhone,
      customerEmail: data.customerEmail,
      callbackUrl: data.callbackUrl,
      returnUrl: data.returnUrl
    };

    const response = await this.httpService.post('/payment/create', paymentRequest);
    return this.mapPaymentResponse(response.data);
  }
}
```

### Payment Flow Architecture
```typescript
export class Payment {
  constructor(
    public readonly id: string,
    public readonly orderId: string,
    public readonly amount: number,
    public readonly currency: string,
    public readonly paymentMethod: PaymentMethod,
    private _status: PaymentStatus,
    public readonly gatewayTransactionId: string | null,
    public readonly createdAt: Date
  ) {}

  // Payment lifecycle management
  public initiate(): void {
    if (this._status !== PaymentStatus.PENDING) {
      throw new BusinessRuleViolationError('Payment can only be initiated from pending status');
    }
    this._status = PaymentStatus.PROCESSING;
  }

  public confirm(gatewayTransactionId: string): void {
    if (this._status !== PaymentStatus.PROCESSING) {
      throw new BusinessRuleViolationError('Payment must be processing to confirm');
    }
    this._status = PaymentStatus.COMPLETED;
  }

  public fail(reason: string): void {
    if (this._status === PaymentStatus.COMPLETED) {
      throw new BusinessRuleViolationError('Cannot fail a completed payment');
    }
    this._status = PaymentStatus.FAILED;
  }
}
```

### Integration with Escrow System
```typescript
@Injectable()
export class ProcessEscrowPaymentUseCase {
  async execute(command: ProcessEscrowPaymentCommand): Promise<Result<ProcessEscrowPaymentResponse>> {
    // 1. Create payment request
    const paymentRequest = await this.paymentGatewayService.createPaymentRequest({
      amount: command.escrowAmount,
      currency: 'XAF',
      orderReference: command.orderId,
      customerPhone: command.buyerPhone,
      customerEmail: command.buyerEmail
    });

    // 2. Save payment record
    const payment = Payment.create({
      orderId: command.orderId,
      amount: command.escrowAmount,
      paymentMethod: command.paymentMethod,
      gatewayReference: paymentRequest.reference
    });

    await this.paymentRepository.save(payment);

    // 3. Notify escrow service
    await this.kafkaProducer.sendPaymentInitiated({
      paymentId: payment.id,
      orderId: command.orderId,
      amount: command.escrowAmount,
      gatewayReference: paymentRequest.reference
    });

    return Result.success({
      paymentId: payment.id,
      paymentUrl: paymentRequest.paymentUrl,
      reference: paymentRequest.reference
    });
  }
}
```

### Implementation Notes
- Implement comprehensive error handling for gateway failures
- Consider implementing payment retry logic
- Implement proper webhook handling for payment confirmations
- Consider fraud detection and prevention measures
- Implement financial reconciliation processes

---

## 🚚 Logistics Service Implementation

### Technology Stack
- **Database**: PostgreSQL with Prisma
- **Tracking Integration**: Multiple courier service APIs
- **Communication**: HTTP endpoints + Kafka events
- **QR Code**: QR code generation and scanning

### Core Responsibilities
- Shipping management and tracking
- Relay point (point de relais) management
- Package tracking and status updates
- Delivery confirmation and logistics workflow
- Integration with multiple transporters

### Relay Point System (From Meeting Notes)
Based on meeting requirements for relay point logistics:
```typescript
export class RelayPoint {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly address: Address,
    public readonly coordinates: GeoCoordinates,
    public readonly operatingHours: OperatingHours,
    public readonly capacity: number,
    public readonly transporterIds: string[],
    public readonly isActive: boolean = true
  ) {}

  public canAcceptPackage(packageSize: PackageSize): boolean {
    return this.isActive && this.hasCapacity() && this.supportsPackageSize(packageSize);
  }

  public generateQRCode(packageId: string): string {
    return this.qrCodeService.generate({
      relayPointId: this.id,
      packageId: packageId,
      timestamp: new Date().toISOString()
    });
  }
}
```

### Package Tracking Workflow (From Meeting Notes)
Implementation of the logistics flow described in meeting notes:
```typescript
@Injectable()
export class PackageTrackingUseCase {
  async execute(command: UpdatePackageStatusCommand): Promise<Result<PackageStatusResponse>> {
    const trackingEvent = PackageTrackingEvent.create({
      packageId: command.packageId,
      status: command.newStatus,
      location: command.location,
      scannedBy: command.scannedBy,
      notes: command.notes
    });

    await this.trackingRepository.save(trackingEvent);

    // Update package status
    const package = await this.packageRepository.findById(command.packageId);
    package.updateStatus(command.newStatus, command.location);
    await this.packageRepository.save(package);

    // Send notifications based on status
    await this.handleStatusNotifications(package, command.newStatus);

    // Auto-notify buyer if final relay point
    if (command.newStatus === PackageStatus.DELIVERED_TO_FINAL_RELAY) {
      await this.notifyBuyerForPickup(package);
    }

    return Result.success({
      packageId: package.id,
      newStatus: command.newStatus,
      estimatedDelivery: package.estimatedDeliveryDate
    });
  }
}
```

### Multi-Transporter Management
```typescript
export class TransporterService {
  constructor(
    private readonly transporters: Map<string, TransporterAdapter>
  ) {}

  async createShipment(data: CreateShipmentData): Promise<ShipmentResponse> {
    // Select best transporter based on route, price, and availability
    const selectedTransporter = await this.selectBestTransporter(
      data.originCity,
      data.destinationCity,
      data.packageSize,
      data.urgency
    );

    return await selectedTransporter.createShipment(data);
  }

  private async selectBestTransporter(
    origin: string,
    destination: string,
    packageSize: PackageSize,
    urgency: UrgencyLevel
  ): Promise<TransporterAdapter> {
    // Algorithm to select optimal transporter
    // Consider: coverage, price, delivery time, reliability
    const availableTransporters = this.getTransportersForRoute(origin, destination);
    return this.rankTransporters(availableTransporters, packageSize, urgency)[0];
  }
}
```

### Integration Events
```typescript
export const LOGISTICS_EVENTS = {
  PACKAGE_CREATED: 'logistics.package.created',
  PACKAGE_PICKED_UP: 'logistics.package.picked_up',
  PACKAGE_IN_TRANSIT: 'logistics.package.in_transit',
  PACKAGE_AT_RELAY_POINT: 'logistics.package.at_relay_point',
  PACKAGE_DELIVERED: 'logistics.package.delivered',
  DELIVERY_DELAYED: 'logistics.delivery.delayed',
  DELIVERY_EXCEPTION: 'logistics.delivery.exception'
} as const;
```

### Implementation Notes
- Implement QR code generation and scanning functionality
- Consider implementing route optimization algorithms
- Implement real-time tracking updates
- Handle delivery exceptions and customer service integration
- Consider implementing delivery cost calculation based on distance matrix

---

## 🔒 Cross-Service Integration Patterns

### Authentication Propagation
```typescript
// Consistent user context across services
export interface ServiceUserContext {
  userId: string;
  email: string;
  role: UserRole;
  permissions: string[];
  correlationId: string;
}

// Header-based context propagation
export const USER_CONTEXT_HEADER = 'x-user-context';
export const CORRELATION_ID_HEADER = 'x-correlation-id';
```

### Event-Driven Communication
```typescript
// Standardized event structure
export interface ServiceEvent<T> {
  eventId: string;
  eventType: string;
  aggregateId: string;
  aggregateType: string;
  version: number;
  timestamp: Date;
  correlationId: string;
  causationId?: string;
  data: T;
  metadata?: Record<string, any>;
}
```

### Service Health and Monitoring
```typescript
// Health check endpoints for all services
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Service health check' })
  async getHealth(): Promise<HealthCheckResponse> {
    return {
      service: process.env.SERVICE_NAME,
      status: 'healthy',
      timestamp: new Date(),
      version: process.env.SERVICE_VERSION,
      dependencies: await this.checkDependencies()
    };
  }
}
```

## Implementation Roadmap

### Phase 1: Foundation Services
1. **Users Service**: Authentication and user management foundation
2. **Announcements Service**: Product catalog and search capabilities

### Phase 2: Transaction Services  
3. **Notifications Service**: Communication infrastructure
4. **Payments Service**: Payment processing integration

### Phase 3: Fulfillment Services
5. **Logistics Service**: Shipping and delivery management

### Phase 4: Integration and Optimization
6. Cross-service integration testing
7. Performance optimization
8. Advanced features and analytics

---

**Status**: Implementation guide based on validated patterns
**Last Updated**: 2025-06-20
**Next Review**: After each service implementation milestone