# Business Requirements - LeBonPlan

## Overview

LeBonPlan is a French e-commerce marketplace platform that enables users to post classified ads, negotiate deals, and conduct secure transactions. The platform serves a multi-sided marketplace connecting buyers, sellers, logistics providers, and administrators.

## Core Business Model

### User Types and Roles

1. **Sellers (Vendeurs)**
   - Post classified advertisements
   - Manage product listings
   - Engage in negotiations with buyers
   - Manage shipping and logistics
   - Promote their products/listings

2. **Buyers (Acheteurs)**
   - Browse and search product listings
   - Negotiate with sellers
   - Complete secure transactions
   - Track orders and deliveries

3. **Administrators**
   - Moderate platform content
   - Manage user accounts and roles
   - Oversee transactions and payments
   - Handle customer support and disputes

4. **Logistics Providers**
   - **Moto Taxis**: Local delivery services
   - **Travel Agencies (Agences de voyages)**: Inter-city transportation
   - **Delivery Points**: Pickup and drop-off locations

## Core E-commerce Features

### Product Listings and Management

- **Product Creation**: Sellers can create detailed product listings
- **Product Categories**: Organized categorization system
- **Product Search**: Advanced search with multiple filters
- **Product Recommendations**: Algorithm-based product suggestions
- **Product Rating**: Rating system for products and sellers

### Negotiation and Communication

- **In-listing Discussion**: Communication system within product listings
- **Price Negotiation**: Built-in negotiation tools between buyers and sellers
- **Real-time Messaging**: Direct communication channels

### Shopping and Cart Management

- **Shopping Cart**: Multi-vendor cart functionality
- **Wishlist**: Save products for later purchase
- **Order Management**: Complete order lifecycle management

### Transaction and Payment Processing

- **Escrow System**: Secure transaction holding mechanism
- **Payment Integration**: Orange Money API integration (under analysis)
- **Synchronous Payments**: Real-time payment processing
- **Commission System**: Platform revenue through transaction fees
- **Transaction Status Tracking**: Complete visibility of transaction states

### Logistics and Delivery

- **Multi-modal Logistics**: Support for various delivery methods
- **QR Code Tracking**: Package tracking through QR code scanning
- **Delivery Points Management**: Network of pickup/drop-off locations
- **Inter-city Shipping**: Travel agency integration for long-distance delivery
- **Last-mile Delivery**: Moto taxi integration for local delivery
- **Distance-based Pricing**: Tariff calculation based on delivery distance

### Promotional Features

- **Product Promotion**: Individual product advertising
- **Seller Promotion**: Enhanced seller visibility
- **Platform Promotions**: Black Friday and seasonal promotions
- **External Advertising**: Third-party promotional content
- **Hero Section Advertising**: Premium placement advertising
- **Dynamic Pricing**: Algorithm-based promotion pricing

## Admin Panel Requirements

### User Management

- **User Account Control**
  - Activate/deactivate user accounts
  - User moderation capabilities
  - Role assignment and management
  - User status monitoring

### Content Moderation

- **Announcement Management**
  - View all product listings
  - Validate, delete, or suspend listings
  - Handle content reporting
  - Content quality control

### Transaction Oversight

- **Transaction Monitoring**
  - View escrowed vs. released transactions
  - Track transaction progression
  - Monitor payment status
  - Handle transaction disputes

### Logistics Management

- **Delivery Point Management**
  - Manage pickup/drop-off locations
  - Configure delivery networks

- **Carrier Management**
  - Manage moto taxi providers
  - Manage travel agency partnerships
  - Delivery tracking and monitoring

### Financial Management

- **Payment Oversight**
  - Monitor payment transactions
  - Handle payment disputes
  - Revenue tracking and reporting

### Advertising Management

- **Promotional Content**
  - Manage sponsored content
  - Configure advertising spaces
  - Handle advertising reports

### System Administration

- **Authentication Management**
  - Admin login/logout functionality
  - Password reset capabilities
  - Session management

- **Multilingual Support**
  - French and English language support
  - Localization management

- **Dashboard and Analytics**
  - Revenue tracking from paid options and commissions
  - Platform usage statistics
  - Performance metrics and KPIs

### Notification Management

- **Notification System**
  - Email and SMS notifications
  - User communication management
  - Automated notifications for transactions

## Business Rules and Constraints

### Logistics Rules

- **Initial Constraint**: One transporter per city initially
- **Scalability Requirement**: Must support multiple transporters per city
- **Delivery Method Selection**: Automatic selection based on distance and location
- **QR Code Workflow**: Standardized scanning process for package tracking

### Pricing and Commission

- **Commission Calculation**: Percentage-based commission on sales
- **Distance-based Pricing**: Delivery cost calculation based on geographical distance
- **Promotional Pricing**: Dynamic pricing for promotional periods

### Content and Quality Control

- **Content Moderation**: All listings subject to admin approval
- **Reporting System**: User-generated content reporting mechanism
- **Quality Standards**: Platform-specific content quality requirements

## Integration Requirements

### Payment Systems

- **Orange Money Integration**: Primary payment gateway
- **Synchronous Processing**: Real-time payment confirmation
- **Escrow Integration**: Secure fund holding mechanism

### Logistics Partners

- **Moto Taxi Networks**: Local delivery integration
- **Travel Agencies**: Inter-city shipping partnerships
- **Delivery Point Networks**: Pickup/drop-off location management

### External Services

- **SMS/Email Services**: Notification delivery
- **Mapping Services**: Distance calculation and routing
- **Analytics Services**: Business intelligence and reporting

## Success Metrics

### Platform Metrics

- **User Acquisition**: New user registration rates
- **Transaction Volume**: Total platform transaction value
- **Commission Revenue**: Platform revenue from transactions
- **User Engagement**: Active user metrics and retention

### Operational Metrics

- **Delivery Success Rate**: Successful delivery completion
- **Transaction Completion Rate**: Successful transaction percentage
- **Customer Satisfaction**: User feedback and ratings
- **Platform Uptime**: System availability and reliability

## Future Considerations

### Scalability Requirements

- **Multi-transporter Support**: Expansion to multiple logistics providers
- **Geographic Expansion**: Platform expansion to additional cities
- **Feature Enhancement**: Continuous feature development and improvement

### Business Model Evolution

- **Revenue Diversification**: Additional monetization strategies
- **Partnership Expansion**: Strategic partnerships with logistics and payment providers
- **Market Expansion**: Potential expansion to additional markets and regions

## Outstanding Questions

1. **Wishlist Management**: Which microservice manages the wishlist functionality?
2. **Rating System**: Where is seller and product rating managed?
3. **Terminology Standardization**: Agreed terminology for products (Annonce, Produit, Article)
4. **Shopping Cart Implementation**: Confirmation of cart implementation in escrow-sales-service