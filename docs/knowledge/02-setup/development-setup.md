# Development Setup Guide - LeBonPlan

## Overview

This guide provides comprehensive instructions for setting up the LeBonPlan e-commerce platform development environment. The platform uses a microservices architecture built with NestJS, managed in a monorepo using Turborepo and PNPM workspaces.

## Prerequisites

### System Requirements

#### Required Software
- **Node.js** (v18 or higher recommended)
- **Docker** and **Docker Compose** (latest stable version)
- **Git** (latest version)

#### Package Manager Installation
```bash
# Install PNPM globally (v10.11.0 or higher)
npm install -g pnpm@10.11.0

# Verify installation
pnpm --version
```

### Operating System Considerations

#### Windows (WSL2 Recommended)
- Use Windows Subsystem for Linux 2 (WSL2) for better performance
- Install Docker Desktop with WSL2 backend
- Configure Windows hosts file for MongoDB replica set (see database setup)

#### macOS/Linux
- Standard Docker installation
- No additional configuration required

## Project Structure

```
lebonplan/
├── packages/                # Shared packages between services
│   ├── shared-auth/        # DVerify authentication, guards
│   ├── shared-kafka/       # Kafka producer/consumer utilities
│   └── shared-logging/     # Winston structured logging
├── services/               # Microservices
│   ├── api-gateway/        # Service discovery and routing
│   ├── announcements-service/ # MongoDB - Product listings
│   ├── escrow-sales-service/  # PostgreSQL/SQLite - Transactions
│   ├── logistics-service/     # Shipping management
│   ├── notifications-service/ # PostgreSQL - Notifications
│   ├── payments-service/      # Payment processing
│   └── users-service/         # PostgreSQL - User management
├── docker/                 # Docker configurations
├── compose.yml            # Development external services
└── turbo.json            # Turborepo configuration
```

## Initial Setup

### 1. Repository Setup

```bash
# Clone the repository
git clone [REPOSITORY_URL]
cd lebonplan

# Switch to development branch if needed
git checkout main  # or your preferred branch
```

### 2. Dependencies Installation

```bash
# Install all dependencies for the monorepo
pnpm install

# This installs dependencies for:
# - All services in services/
# - All packages in packages/
# - Root workspace configuration
```

### 3. Environment Configuration

#### Copy Environment Files
```bash
# Copy environment files for each service
# Users Service
cp services/users-service/.env.example services/users-service/.env

# Announcements Service
cp services/announcements-service/.env.example services/announcements-service/.env

# Escrow Sales Service
cp services/escrow-sales-service/.env.example services/escrow-sales-service/.env

# Notifications Service
cp services/notifications-service/.env.example services/notifications-service/.env

# Payments Service
cp services/payments-service/.env.example services/payments-service/.env

# Logistics Service
cp services/logistics-service/.env.example services/logistics-service/.env
```

#### Standard Environment Variables
```bash
# Service Identity
SERVICE_NAME=service-name
SERVICE_VERSION=1.0.0
NODE_ENV=development

# Database Configuration
DATABASE_URL=postgresql://user:pass@localhost:5432/database
# or: file:./dev.db (SQLite for escrow-sales-service)
# or: mongodb://admin:secret@localhost:27017/database

# Kafka Configuration
KAFKA_CLIENT_ID=service-name
KAFKA_BROKERS=localhost:9092
KAFKA_GROUP_ID=service-group

# Inter-Service Communication
ANNOUNCEMENTS_SERVICE_URL=http://localhost:3001
USERS_SERVICE_URL=http://localhost:3002
ESCROW_SALES_SERVICE_URL=http://localhost:3003
NOTIFICATIONS_SERVICE_URL=http://localhost:3004
PAYMENTS_SERVICE_URL=http://localhost:3005
LOGISTICS_SERVICE_URL=http://localhost:3006

# Logging Configuration
LOG_LEVEL=debug
LOG_FILE_PATH=./logs/service.log
CORRELATION_ID_HEADER=x-correlation-id

# Authentication (DVerify)
DVERIFY_API_KEY=your-dverify-key
DVERIFY_API_URL=https://api.dverify.com

# Storage (MinIO)
MINIO_ENDPOINT=localhost:9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
```

### 4. External Services Setup

#### Start Infrastructure Services
```bash
# Start all required external services
docker-compose up -d

# This starts:
# - MongoDB (27017) with Mongo Express UI (8081)
# - PostgreSQL (5432) with pgAdmin (8889)
# - Elasticsearch (9200)
# - Redis (6379)
# - Kafka (9092) with Zookeeper (2181)
# - MinIO (9000) with Console (9001)
# - Consul (8500)
```

#### Verify Services
```bash
# Check all containers are running
docker-compose ps

# Check logs for any issues
docker-compose logs -f [service-name]
```

## Database Setup

### Automated Database Setup
```bash
# Setup all databases
pnpm db:setup

# Setup specific service database
pnpm db:setup:escrow
```

### Manual Database Setup (if needed)

#### PostgreSQL Services
```bash
# Users Service
cd services/users-service
pnpm prisma:generate
pnpm prisma:migrate

# Notifications Service
cd services/notifications-service
pnpm prisma:generate
pnpm prisma:migrate

# Escrow Sales Service (if using PostgreSQL in production)
cd services/escrow-sales-service
pnpm prisma:generate
pnpm prisma:migrate
```

#### MongoDB Services
```bash
# Announcements Service
cd services/announcements-service
# MongoDB setup is handled automatically by the service
```

## Development Workflow

### 1. Build Shared Packages

```bash
# Build all shared packages first (required dependency)
pnpm build:shared

# This builds:
# - @lebonplan/shared-auth
# - @lebonplan/shared-kafka
# - @lebonplan/shared-logging
```

### 2. Start Development Services

#### Start All Services
```bash
# Start all microservices in development mode
pnpm dev

# Services will start on:
# - API Gateway: http://localhost:3000
# - Announcements Service: http://localhost:3001
# - Users Service: http://localhost:3002
# - Escrow Sales Service: http://localhost:3003
# - Notifications Service: http://localhost:3004
# - Payments Service: http://localhost:3005
# - Logistics Service: http://localhost:3006
```

#### Start Individual Services
```bash
# Start specific services
pnpm dev:users           # Users service only
pnpm dev:announcements   # Announcements service only
pnpm dev:escrow         # Escrow sales service only
pnpm dev:notifications  # Notifications service only
pnpm dev:payments       # Payments service only
pnpm dev:logistics      # Logistics service only
```

#### Development with Hot Reload
```bash
# Services automatically restart on code changes
# Turborepo manages dependencies and rebuilds shared packages as needed
```

### 3. Verify Setup

#### Check Service Health
```bash
# Check all services are running
curl http://localhost:3000/health  # API Gateway
curl http://localhost:3001/health  # Announcements Service
curl http://localhost:3002/health  # Users Service
curl http://localhost:3003/health  # Escrow Sales Service
```

#### Check API Documentation
```bash
# Access Swagger documentation
open http://localhost:3000/api    # API Gateway docs
open http://localhost:3001/api    # Announcements Service docs
open http://localhost:3002/api    # Users Service docs
open http://localhost:3003/api    # Escrow Sales Service docs
```

## Development Commands Reference

### Package Management
```bash
# Install dependencies
pnpm install

# Add dependency to specific service
pnpm add [package] --filter=users-service

# Add dependency to workspace root
pnpm add [package] -w

# Update dependencies
pnpm update
```

### Building
```bash
# Build everything
pnpm build

# Build shared packages only
pnpm build:shared

# Build specific service
pnpm build:users
pnpm build:announcements
pnpm build:escrow
pnpm build:notifications
pnpm build:payments
pnpm build:logistics
```

### Database Operations
```bash
# Setup all databases
pnpm db:setup

# Reset all databases
pnpm db:reset

# Service-specific database operations
pnpm db:setup:escrow
pnpm db:reset:escrow
```

### Testing
```bash
# Run all tests
pnpm test

# Run tests for specific service
pnpm test --filter=users-service

# Run tests in watch mode
cd services/users-service
pnpm test:watch

# Run end-to-end tests
pnpm test:e2e
```

### Code Quality
```bash
# Run linting
pnpm lint

# Fix linting issues
pnpm lint:fix

# Format code
pnpm format

# Type checking
pnpm type-check
```

### Service-Specific Commands

#### Within Service Directories
```bash
# Prisma commands (PostgreSQL/SQLite services)
pnpm prisma:generate     # Generate Prisma client
pnpm prisma:migrate      # Run database migrations
pnpm prisma:studio       # Open Prisma Studio
pnpm prisma:format       # Format Prisma schema

# NestJS commands
pnpm start:dev          # Start in development mode
pnpm start:debug        # Start with debugging
pnpm start:prod         # Start in production mode
```

## Troubleshooting

### Common Issues and Solutions

#### Dependency Issues
```bash
# Clear PNPM cache
pnpm store prune

# Remove node_modules and reinstall
rm -rf node_modules
pnpm install

# Clear package-lock files
find . -name "pnpm-lock.yaml" -delete
pnpm install
```

#### Build Issues
```bash
# Clean Turborepo cache
pnpm dlx turbo clean

# Rebuild shared packages
pnpm build:shared

# Clean and rebuild everything
pnpm dlx turbo clean
pnpm build
```

#### Database Issues
```bash
# Reset all databases
pnpm db:reset

# Reset specific database
pnpm db:reset:escrow

# Check database connections
docker-compose logs postgres
docker-compose logs mongodb
```

#### Service Startup Issues
```bash
# Check external services
docker-compose ps

# Restart external services
docker-compose restart

# Check service logs
pnpm dev:users 2>&1 | tee user-service.log
```

#### Port Conflicts
```bash
# Check what's using ports
lsof -i :3000  # API Gateway
lsof -i :3001  # Announcements Service
lsof -i :3002  # Users Service

# Kill processes using ports
kill -9 $(lsof -t -i:3000)
```

### Environment-Specific Issues

#### Windows with WSL2
```bash
# If experiencing file system performance issues
# Move project to WSL2 file system
mv /mnt/c/projects/lebonplan ~/lebonplan

# Update Windows hosts file for MongoDB (see database setup guide)
```

#### macOS
```bash
# If experiencing port binding issues
# Check for conflicting services
brew services list | grep -E "(postgres|mongo|redis)"

# Stop conflicting services
brew services stop postgresql
brew services stop mongodb-community
```

#### Linux
```bash
# If experiencing permission issues
# Fix Docker permissions
sudo usermod -aG docker $USER
newgrp docker

# Fix file permissions
chmod +x scripts/*.sh
```

## Development Best Practices

### Code Organization
1. **Vertical Development**: Implement one complete feature end-to-end before starting the next
2. **Clean Architecture**: Follow domain → application → infrastructure layers
3. **Shared Packages**: Use `workspace:*` protocol for internal dependencies

### Database Management
1. **Migrations**: Always create migrations for schema changes
2. **Seeding**: Use seed scripts for development data
3. **Backup**: Regular backups of development databases

### Service Development
1. **Service Independence**: Each service should be runnable independently
2. **Environment Variables**: Use `.env` files for configuration
3. **Logging**: Include correlation IDs for distributed tracing

### Testing Strategy
1. **Unit Tests**: Test business logic in isolation
2. **Integration Tests**: Test API endpoints and database interactions
3. **End-to-End Tests**: Test complete user workflows

## IDE Configuration

### Visual Studio Code
```json
// .vscode/settings.json
{
  "typescript.preferences.importModuleSpecifier": "non-relative",
  "typescript.preferences.includePackageJsonAutoImports": "auto",
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "files.exclude": {
    "**/node_modules": true,
    "**/dist": true,
    "**/.turbo": true
  }
}
```

### Recommended Extensions
- TypeScript Hero
- Prettier - Code formatter
- ESLint
- Prisma
- Docker
- REST Client

## Monitoring and Observability

### Development Monitoring
```bash
# Access service UIs
open http://localhost:8081    # Mongo Express
open http://localhost:8889    # pgAdmin
open http://localhost:9001    # MinIO Console
open http://localhost:8500    # Consul UI
```

### Log Monitoring
```bash
# Tail logs for all services
docker-compose logs -f

# Tail logs for specific service
docker-compose logs -f postgres
docker-compose logs -f mongodb

# Application logs
tail -f services/users-service/logs/service.log
```

## Performance Optimization

### Development Performance
1. **Turborepo Caching**: Leverages build caching for faster rebuilds
2. **PNPM**: Efficient package management with shared dependencies
3. **Hot Reload**: Automatic service restart on code changes

### Resource Management
```bash
# Monitor resource usage
docker stats

# Limit Docker resources if needed
# Edit Docker Desktop settings or docker-compose.yml
```

## Next Steps

Once development environment is set up:

1. **Explore Services**: Start with escrow-sales-service (most complete implementation)
2. **Review Architecture**: Read system architecture documentation
3. **Run Tests**: Ensure all tests pass
4. **Create Feature**: Follow vertical development methodology
5. **Deploy**: Set up staging environment

## Related Documentation

- [Database Setup Guide](./database-setup.md)
- [Deployment Guide](./deployment-guide.md)
- [System Architecture](../01-architecture/system-architecture.md)
- [Implementation Guide](../04-implementation/implementation-guide.md)

---

**Status**: Current and validated
**Last Updated**: 2025-06-20
**Next Review**: When significant changes are made to development setup