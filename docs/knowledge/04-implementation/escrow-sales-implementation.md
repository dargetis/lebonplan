# Escrow Sales Service Implementation Guide

## Current vs Target Architecture Analysis

### Current Structure Issues

The current escrow-sales-service suffers from several architectural problems:

#### Architecture Problems
1. **Monolithic app.module.ts**: 80+ providers without logical separation
2. **Mixed Use Cases**: No domain-based grouping
3. **Tight Coupling**: Impossible to test/develop domains in isolation
4. **Difficult Maintenance**: Changes in one domain impact everything

#### Functional Issues
1. **Random IDs**: Some endpoints return generated IDs instead of database ones
2. **Non-functional clear cart**: Marked TODO, does nothing
3. **Failing remove cart item**: Fails if item added without couponId
4. **Unusable endpoints**: Returns not usable in certain cases

#### Development Issues
1. **Horizontal development**: Tendency to create all entities → all repos → all use cases
2. **Missing tests**: No functional validation
3. **Complex debugging**: Difficult to isolate problems

### Target Modular Structure

```
src/
├── modules/                         # Domain-based organization
│   ├── shared.module.ts            # Shared services (DB, Auth)
│   ├── cart.module.ts              # Cart domain isolated
│   ├── negotiation.module.ts       # Negotiation domain isolated  
│   ├── order.module.ts             # Order domain isolated
│   └── escrow.module.ts            # Escrow domain isolated
├── application/use-cases/          # Use Cases organized by domain
│   ├── commands/cart/              # Cart commands grouped
│   ├── commands/negotiations/      # Negotiation commands grouped
│   ├── commands/orders/            # Order commands grouped
│   └── commands/escrows/           # Escrow commands grouped
└── app.module.ts                   # Imports modules only
```

## Data Model Design

### Multi-Vendor Order Concept

**Principle**: One grouped order with one Escrow per seller for granular visibility

```prisma
model Order {
  id          String      @id @default(cuid())
  buyerId     String      # ONE buyer
  totalAmount Int         # Total for ENTIRE order
  status      OrderStatus @default(PENDING)
  
  # Delivery info
  buyerPhone    String
  buyerEmail    String  
  relayPointId  String
  
  # 1:N Relations - Multi-vendor
  items   OrderItem[]   # All items (different vendors)
  escrows Escrow[]      # One escrow PER vendor
}

model OrderItem {
  id                String   @id
  orderId          String   
  announceId       String   
  sellerId         String   # ESSENTIAL: Item seller
  name             String   # Frozen for historical integrity
  quantity         Int
  unitPrice        Int      # Final price (after coupon)
  originalUnitPrice Int     # Original price (before coupon)
  couponId         String?
  discountAmount   Int      @default(0)
  metadata         Json     @default("{}")
}

model Escrow {
  id         String       @id
  orderId    String       
  buyerId    String       # For direct queries
  sellerId   String       # For direct queries  
  amount     Int          # Amount for THIS vendor only
  status     EscrowStatus @default(PENDING)
  
  fundsLockedAt   DateTime?
  fundsReleasedAt DateTime?
  
  @@unique([orderId, sellerId]) # One escrow per (order, seller)
}
```

### Granular Status for Partial Deliveries

#### OrderStatus (Global)
```prisma
enum OrderStatus {
  PENDING           # Created
  PAYMENT_REQUESTED # Payment request
  PAYMENT_CONFIRMED # Paid, escrows created
  PARTIALLY_SHIPPED # Some vendors shipped
  PARTIALLY_DELIVERED # Some parts delivered
  FULLY_DELIVERED   # Everything delivered
  COMPLETED         # Everything paid/refunded
  CANCELLED | DISPUTED
}
```

#### EscrowStatus (Per Vendor)
```prisma
enum EscrowStatus {
  PENDING         # Created
  FUNDS_LOCKED    # Money locked
  SHIPPED         # Vendor shipped
  DELIVERED       # Buyer confirms receipt
  FUNDS_RELEASED  # Money released to vendor
  DISPUTE         # Problem with this vendor
  REFUNDED        # Refunded to buyer
}
```

## Business Flow Implementation

### Normal Case (All Deliver)
```
Multi-vendor Cart → CreateOrderFromCart (1 Order + N Escrows)
→ StartPaymentRequest → ConfirmPayment → All Escrows.FUNDS_LOCKED
→ Each vendor delivers → ConfirmPartialShipping → SendMoneyToSeller
→ All Escrows.FUNDS_RELEASED → Order.COMPLETED
```

### Problematic Case (Partial Deliveries)
```
Order with 3 vendors:
→ Vendor A delivers ✅ → Escrow_A.FUNDS_RELEASED
→ Vendor B delivers ✅ → Escrow_B.FUNDS_RELEASED  
→ Vendor C problem ❌ → Escrow_C.DISPUTE → Escrow_C.REFUNDED
→ Order.COMPLETED (with partial refund)
```

## Module Structure Implementation

### Domain Modules Organization
```
src/modules/
├── shared.module.ts      # Database, Auth, External services
├── cart.module.ts        # AddToCart, GetCart, RemoveCartItem
├── negotiation.module.ts # Negotiations + Messages + Coupons
├── order.module.ts       # CreateOrder, StartPayment, ConfirmPayment
└── escrow.module.ts      # CreateEscrow, ConfirmShipping, SendMoney
```

### Use Cases Organization by Domain
```
src/application/use-cases/
├── cart/
│   ├── commands/
│   │   ├── add-to-cart.{command,usecase}.ts
│   │   └── remove-cart-item.{command,usecase}.ts
│   └── queries/
│       └── get-cart.{query,usecase}.ts
├── negotiations/
│   ├── commands/
│   │   ├── start-negotiation.{command,usecase}.ts
│   │   ├── send-message.{command,usecase}.ts
│   │   └── create-negotiation-coupon.{command,usecase}.ts
│   └── queries/
│       ├── get-messages.{query,usecase}.ts
│       ├── get-negotiation.{query,usecase}.ts
│       └── get-negotiation-status.{query,usecase}.ts
├── orders/
│   ├── commands/
│   │   ├── create-order-from-cart.{command,usecase}.ts
│   │   ├── start-payment-request.{command,usecase}.ts
│   │   └── confirm-payment.{command,usecase}.ts
│   └── queries/
│       ├── get-order.{query,usecase}.ts
│       └── get-my-orders.{query,usecase}.ts
└── escrows/
    ├── commands/
    │   ├── create-escrow.{command,usecase}.ts
    │   ├── confirm-partial-shipping.{command,usecase}.ts
    │   ├── send-money-to-seller.{command,usecase}.ts
    │   ├── create-dispute.{command,usecase}.ts
    │   └── refund-partial-order.{command,usecase}.ts
    └── queries/
        ├── get-escrow.{query,usecase}.ts
        └── get-my-escrows.{query,usecase}.ts
```

## External Service Integrations

### Payment Service Interface
```typescript
interface PaymentService {
  createPaymentRequest(data): Promise<PaymentResponse>    # Buyers → System
  verifyPayment(paymentId): Promise<VerificationResult>   # Verify receipt
  createSellerPayment(data): Promise<SellerPaymentResponse> # System → Vendors
}
```

### Announce Service & Logistics Service
- **Announce**: Validation availability, price, ownership
- **Logistics**: Shipping management, tracking, delivery confirmations

## Architecture Patterns Implementation

### Use Case Pattern
- Dependency injection via tokens
- Result<T> for error handling
- Logging start/end with metrics
- Kafka events for other services
- Direct calls to other Use Cases within same service

### Communication Patterns
- **Kafka**: Inter-microservices only
- **Direct calls**: Intra-microservice (Use Case → Use Case)
- **Event Handlers**: Process incoming events (≠ services)

## Current Issues to Fix

### Functional Bugs Identified
1. **Randomly generated IDs** instead of database ones
2. **Clear cart**: Exists but marked TODO, non-functional
3. **Remove cart item**: Fails if item added without specified couponId
4. **Unusable endpoints**: Returns not usable in certain cases

### Architecture Issues
1. **No modularity**: Everything in app.module.ts
2. **Tight coupling**: Use Cases directly in app.module
3. **Missing tests**: No functional validation
4. **Unsafe API**: Silent failures, insufficient error handling

## Implementation Process

### 1. Complete Audit (First Step)
- Request all existing files (current structure)
- Test current functionalities
- Identify naming conventions used
- Document implemented patterns (Result, UseCase, Repository)
- Identify bugs and dysfunctions

### 2. Progressive Refactoring
1. Create modules without breaking existing code
2. Migrate components progressively
3. Fix identified bugs during migration
4. Validate each module before the next

### 3. New Features (Vertical Development)
For EACH new feature:
1. Complete end-to-end implementation (Entity → UseCase → Controller)
2. Mandatory human functional testing
3. Validation before next feature
4. One feature at a time

### 4. Global Testing (Final Phase)
After complete implementation:
1. Unit tests (Entities + Use Cases)
2. Integration tests (Controllers + Repositories)
3. E2E tests (Complete business scenarios)
4. Load tests (K6 - user journeys)

## Testing & Observability

### Testing Strategy
- **Unit**: Entities + Use Cases (mocked dependencies)
- **Integration**: Controllers + Repositories + Flows
- **E2E**: Complete business scenarios
- **Tools**: Jest + Supertest + K6 for load testing

### Business Metrics
- Cart → Order conversion
- Delivery time per vendor
- Dispute/refund rates
- Transaction volume

## Evolution Tracking

### Decision History
- **Original Decision**: Single monolithic module structure
- **Current Status**: Modular architecture with domain separation
- **Justification**: Improved maintainability, testability, and development velocity
- **Rollback Info**: Preserve current app.module.ts as reference during migration

### Implementation Status
- **Target Architecture**: Defined above
- **Current Implementation**: Legacy monolithic structure
- **Migration Strategy**: Progressive refactoring with validation gates
- **Quality Gates**: Module-by-module validation with human testing

**Warning**: This guide defines the TARGET ARCHITECTURE. Implementation must be incremental, tested, and validated at each step by humans. ALWAYS fix existing bugs before adding new functionalities.