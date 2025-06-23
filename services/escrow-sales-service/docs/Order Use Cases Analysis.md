# Order Use Cases Analysis

The order module follows **Clean Architecture** with **CQRS pattern** (Command Query Responsibility Segregation), separating commands (write operations) from queries (read operations).

## **Commands (Write Operations)**

### 1. **CreateOrderFromCartUseCase**
- **Purpose**: Converts a shopping cart into a formal order
- **Process**:
  1. Validates cart exists and isn't empty
  2. Enriches cart items with announcement data (title, seller info, availability)
  3. Creates Order entity with OrderItems
  4. Saves order to database
  5. Clears the cart
  6. Publishes `escrow.order.created` Kafka event
- **Response**: Order summary with seller breakdown and item counts
- **Business Logic**: Multi-seller support, automatic cart clearing on success

### 2. **StartPaymentRequestUseCase**
- **Purpose**: Initiates payment process for an order
- **Process**:
  1. Validates order exists and user authorization
  2. Checks order is in PENDING status
  3. Makes synchronous call to Payment Service
  4. Updates order status to PAYMENT_REQUESTED
  5. Publishes `escrow.payment.initiated` Kafka event
- **Response**: Payment URL, provider info, instructions, expiration
- **Integration**: Direct synchronous call to payment service (not async)

### 3. **ConfirmPaymentUseCase**
- **Purpose**: Confirms successful payment and creates escrow funds
- **Process**:
  1. Validates order and payment IDs
  2. Checks order is in PAYMENT_REQUESTED status
  3. Updates order status to PAID
  4. **Creates escrow accounts** for each seller (direct UseCase call)
  5. Publishes `escrow.payment.completed` Kafka event
- **Key Feature**: Automatically creates separate escrow accounts for each seller
- **Response**: Escrow creation details per seller

## **Queries (Read Operations)**

### 4. **GetOrderUseCase**
- **Purpose**: Retrieves detailed order information
- **Authorization**: Only the buyer can view their order
- **Response**: Complete order details including all items with pricing breakdown
- **Features**: Full item details with discount information, coupon usage

### 5. **GetMyOrdersUseCase**
- **Purpose**: Lists all orders for a buyer with pagination
- **Features**: 
  - Pagination support (limit/offset)
  - Order summary format (less detailed than GetOrder)
  - Seller breakdown with item counts per seller
- **Response**: Paginated list with metadata

## **Architecture Patterns**

### **Clean Architecture Implementation**:
- **Domain Entities**: Order, OrderItem with business logic
- **Application Layer**: Use cases encapsulate business workflows
- **Infrastructure**: Repositories for data access, external service calls

### **CQRS Pattern**:
- **Commands**: Modify state, return operation results
- **Queries**: Read-only, optimized for specific views
- **Separation**: Different models for writes vs reads

### **Event-Driven Architecture**:
- **Kafka Events**: `order.created`, `payment.initiated`, `payment.completed`
- **Async Communication**: With other services (notifications, logistics)
- **Event Sourcing**: Order state changes tracked via events

## **Key Business Features**

### **Multi-Seller Support**:
- Orders can contain items from multiple sellers
- Automatic seller grouping and amount calculation
- Separate escrow creation per seller

### **Payment Flow**:
```
PENDING → PAYMENT_REQUESTED → PAID → [ESCROWS_CREATED]
```

### **Escrow Integration**:
- Automatic escrow creation after payment confirmation
- One escrow per seller with their portion of payment
- Direct use case call (not async) for immediate escrow creation

### **Cart Integration**:
- Seamless cart-to-order conversion
- Cart cleared only after successful order creation
- Announcement data enrichment during conversion

## **External Dependencies**:
- **AnnounceService**: Validates product availability and fetches details
- **PaymentService**: Handles payment processing
- **CartRepository**: Cart management
- **CreateEscrowUseCase**: Escrow account creation
- **KafkaProducerService**: Event publishing

This implementation demonstrates sophisticated e-commerce order management with proper separation of concerns, multi-seller support, and integrated escrow functionality for secure transactions.