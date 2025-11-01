# API Specifications - LeBonPlan

## Overview

This document outlines the API requirements, corrections, and specifications for the LeBonPlan e-commerce marketplace platform. The APIs are organized by microservice and include authentication, error handling, and integration requirements.

## Authentication and Authorization

### DVerify Integration

- **Authentication Method**: DVerify system (not standard JWT)
- **Authorization**: Role-based access control (RBAC)
- **Session Management**: Secure session handling with proper timeout
- **Multi-language Support**: French and English authentication messages

### Admin Authentication

- **Login Endpoint**: Admin-specific authentication
- **Logout Functionality**: Secure session termination
- **Password Reset**: Admin password reset workflow
- **Role Assignment**: Dynamic role assignment capabilities

## API Error Handling Standards

### Authentication Errors

#### Login Corrections (Already Implemented)

- **401 Unauthorized**: "Email and password not verified"
  - **Use Case**: Invalid credentials provided
  - **Response Format**: Standard error structure with localized message

- **404 Not Found**: "User does not exist" or "Password invalid"
  - **Use Case**: User account not found or incorrect password
  - **Response Format**: Specific error message for debugging

### Password Management

#### Forgot Password Corrections Required

- **Missing Verification Step**: Add password verification step to forgot password flow
- **Required Flow**: 
  1. Request password reset
  2. Verify reset token
  3. Confirm new password
  4. Complete password reset

### General Error Standards

- **Error Response Format**: Consistent JSON error structure
- **HTTP Status Codes**: Standard HTTP status code usage
- **Localization**: Error messages in French and English
- **Correlation IDs**: Error tracking with correlation identifiers

## Service-Specific API Requirements

### Announcements Service API

#### Endpoint Corrections Required

- **Remove Endpoint**: Remove `/search` endpoint (functionality integrated into main listing endpoint)

#### Main Listing Endpoint Enhancements

- **Add Filter**: `sellerID` filter parameter
- **Query Parameters** (all optional):
  - `search`: Text search query
  - `limit`: Result limit
  - `order`: Ordering field
  - `sort`: Sort direction (asc, desc)
  - `sellerID`: Filter by seller ID
  - `promotionID`: Filter by promotion ID
  - `categoryID`: Filter by category ID
  - `recommended`: Boolean for recommended products
  - `price`: Specific price filter
  - `priceMin`: Minimum price filter
  - `priceMax`: Maximum price filter

#### Parameter Requirements

- **No Required Parameters**: All query parameters are optional
- **Default Behavior**: Return all announcements when no parameters provided
- **Validation**: Proper parameter validation and error messages

### Users Service API

#### User Management Endpoints

- **User CRUD Operations**: Create, read, update, delete users
- **Account Status Management**: Activate/deactivate accounts
- **Role Management**: Assign and manage user roles
- **User Moderation**: Moderation controls and flags

#### Authentication Endpoints

- **Login**: User authentication with DVerify
- **Logout**: Secure session termination
- **Password Reset**: Complete password reset workflow
- **Profile Management**: User profile update capabilities

### Escrow Sales Service API

#### Shopping Cart Management

- **Cart Operations**: Add, remove, update cart items
- **Multi-vendor Support**: Handle items from multiple sellers
- **Cart Persistence**: Maintain cart state across sessions
- **Cart Validation**: Validate cart contents before checkout

#### Order Management

- **Order Creation**: Create orders from cart contents
- **Order Status Tracking**: Real-time order status updates
- **Order History**: Complete order history for users
- **Order Modification**: Handle order changes and cancellations

#### Transaction Management

- **Escrow Operations**: Hold and release funds
- **Payment Processing**: Integration with payment services
- **Transaction Tracking**: Complete transaction lifecycle
- **Dispute Handling**: Transaction dispute management

#### Wishlist Management

- **Wishlist Operations**: Add/remove items from wishlist
- **Wishlist Persistence**: Maintain wishlist across sessions
- **Wishlist Sharing**: Share wishlist functionality

### Notifications Service API

#### Notification Delivery

- **Email Notifications**: SMTP-based email delivery
- **SMS Notifications**: SMS gateway integration
- **Push Notifications**: Real-time push notification support
- **Notification Templates**: Multilingual notification templates

#### Notification Management

- **Notification History**: Track sent notifications
- **Delivery Status**: Track notification delivery success
- **User Preferences**: Manage user notification preferences
- **Bulk Notifications**: Mass notification capabilities

### Payments Service API

#### Payment Processing

- **Orange Money Integration**: Primary payment gateway
- **Synchronous Payments**: Real-time payment processing
- **Payment Validation**: Payment verification and confirmation
- **Refund Processing**: Handle payment refunds

#### Financial Reporting

- **Transaction Reporting**: Financial transaction reports
- **Commission Tracking**: Platform commission calculations
- **Revenue Analytics**: Revenue tracking and analysis
- **Payment Reconciliation**: Payment matching and reconciliation

### Logistics Service API

#### Delivery Management

- **Delivery Creation**: Create delivery requests
- **Delivery Tracking**: QR code-based tracking system
- **Delivery Status Updates**: Real-time delivery status
- **Delivery Completion**: Complete delivery workflow

#### Logistics Provider Management

- **Carrier Management**: Manage moto taxis and travel agencies
- **Route Optimization**: Optimal delivery route calculation
- **Delivery Points**: Manage pickup and drop-off locations
- **Distance Calculation**: Calculate delivery distances and costs

## Integration Requirements

### Inter-Service Communication

#### Kafka Message Broker

- **Event-Driven Architecture**: Async communication via Kafka
- **Message Schemas**: Standardized message formats
- **Event Sourcing**: Event tracking and replay capabilities
- **Message Reliability**: Guaranteed message delivery

#### Service Discovery

- **Consul Integration**: Service registration and discovery
- **Health Checks**: Service health monitoring
- **Load Balancing**: Automatic service load balancing
- **Service Mesh**: Inter-service communication management

### External Integrations

#### Payment Gateway Integration

- **Orange Money API**: Payment processing integration
- **Payment Webhooks**: Real-time payment status updates
- **Payment Security**: PCI compliance and security standards
- **Payment Reconciliation**: Automated payment matching

#### Logistics Integration

- **Moto Taxi APIs**: Local delivery provider integration
- **Travel Agency APIs**: Inter-city delivery integration
- **Mapping Services**: Distance and route calculation
- **QR Code Generation**: Dynamic QR code creation

### Database Integration

#### Multi-Database Support

- **MongoDB**: Document storage for announcements
- **PostgreSQL**: Relational data for users and notifications
- **SQLite**: Development database for escrow service
- **Redis**: Caching and session storage

#### Data Consistency

- **Transaction Management**: ACID compliance where required
- **Event Sourcing**: Audit trail and data recovery
- **Data Synchronization**: Cross-service data consistency
- **Backup and Recovery**: Data protection and recovery procedures

## API Documentation Requirements

### OpenAPI/Swagger Documentation

- **Complete API Documentation**: All endpoints documented
- **Request/Response Examples**: Sample requests and responses
- **Error Code Documentation**: Complete error code reference
- **Authentication Documentation**: Authentication flow documentation

### API Testing

- **Unit Tests**: Individual endpoint testing
- **Integration Tests**: Cross-service API testing
- **Performance Tests**: API performance and load testing
- **Security Tests**: API security and vulnerability testing

## Security Requirements

### API Security

- **Authentication Required**: All endpoints require authentication
- **Authorization Controls**: Role-based access control
- **Rate Limiting**: API rate limiting and throttling
- **Input Validation**: Comprehensive input validation

### Data Protection

- **Data Encryption**: Encrypt sensitive data in transit and at rest
- **PII Protection**: Personal information protection
- **GDPR Compliance**: European data protection compliance
- **Audit Logging**: Comprehensive API audit logging

## Performance Requirements

### Response Time Standards

- **API Response Time**: < 200ms for read operations
- **Search Response Time**: < 500ms for complex searches
- **Payment Processing**: < 3 seconds for payment confirmation
- **File Upload**: Optimized large file upload handling

### Scalability Requirements

- **Horizontal Scaling**: Support for multiple service instances
- **Database Scaling**: Database read/write scaling
- **Caching Strategy**: Comprehensive caching implementation
- **CDN Integration**: Content delivery network support

## Monitoring and Observability

### API Monitoring

- **Health Checks**: Service health monitoring endpoints
- **Metrics Collection**: API usage and performance metrics
- **Error Tracking**: Comprehensive error tracking and alerting
- **Distributed Tracing**: Request tracing across services

### Logging Requirements

- **Structured Logging**: JSON-formatted log entries
- **Correlation IDs**: Request correlation across services
- **Log Levels**: Appropriate log level usage
- **Log Retention**: Log retention and archival policies

## Outstanding API Questions

1. **Microservice Assignment**: Which microservice manages wishlist functionality?
2. **Rating System**: API endpoints for seller and product ratings
3. **Terminology**: Standardized API terminology for products (Annonce, Produit, Article)
4. **Shopping Cart**: Confirmation of cart API implementation in escrow-sales-service