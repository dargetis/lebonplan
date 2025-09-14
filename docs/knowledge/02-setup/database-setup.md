# Database Setup Guide - LeBonPlan

## Overview

This guide provides comprehensive database setup instructions for the LeBonPlan platform. The system uses multiple databases following the "database per service" microservices pattern, with different database technologies optimized for each service's specific needs.

## Database Architecture

### Database Distribution by Service

| Service                   | Database          | Purpose                                | Environment |
| ------------------------- | ----------------- | -------------------------------------- | ----------- |
| **users-service**         | PostgreSQL        | User management, authentication, roles | Production  |
| **notifications-service** | PostgreSQL        | Notification delivery tracking         | Production  |
| **escrow-sales-service**  | SQLite/PostgreSQL | Transactions, negotiations, orders     | Dev/Prod    |
| **announcements-service** | MongoDB           | Product listings, flexible content     | Production  |
| **Search Integration**    | Elasticsearch     | Full-text search, analytics            | Production  |
| **Caching**               | Redis             | Session management, caching            | Production  |

### Technology Rationale

#### PostgreSQL Services
- **ACID Compliance**: Critical for financial and user data
- **Strong Consistency**: Required for transactional integrity
- **Mature Ecosystem**: Robust tooling and extensions
- **Used by**: users-service, notifications-service, escrow-sales-service (production)

#### MongoDB Services
- **Flexible Schema**: Ideal for product catalogs with varying attributes
- **Horizontal Scaling**: Better performance for read-heavy workloads
- **JSON-native**: Matches application data structures
- **Used by**: announcements-service

#### SQLite (Development)
- **Zero Configuration**: No setup required for development
- **Fast Iteration**: Immediate database availability
- **File-based**: Easy backup and reset
- **Used by**: escrow-sales-service (development only)

## Database Setup

### Automated Setup (Recommended)

```bash
# Setup all databases
pnpm db:setup

# Setup specific service database
pnpm db:setup:escrow
```

### Manual Setup

#### 1. External Services Setup

```bash
# Start all database services via Docker
docker-compose up -d postgres mongodb redis elasticsearch

# Verify services are running
docker-compose ps
```

#### 2. PostgreSQL Services Setup

##### Users Service Database
```bash
cd services/users-service

# Generate Prisma client
pnpm prisma:generate

# Run database migrations
pnpm prisma:migrate

# Optional: Seed development data
pnpm db:seed

# Open Prisma Studio (database GUI)
pnpm prisma:studio
```

##### Notifications Service Database
```bash
cd services/notifications-service

# Generate Prisma client
pnpm prisma:generate

# Run database migrations
pnpm prisma:migrate

# Optional: Seed development data
pnpm db:seed
```

##### Escrow Sales Service Database
```bash
cd services/escrow-sales-service

# For development (SQLite)
pnpm prisma:generate
pnpm prisma:migrate

# For production (PostgreSQL)
# Update DATABASE_URL in .env to PostgreSQL connection
DATABASE_URL="postgresql://user:password@localhost:5432/escrow_sales"
pnpm prisma:generate
pnpm prisma:migrate
```

#### 3. MongoDB Services Setup

##### Announcements Service Database
```bash
cd services/announcements-service

# MongoDB setup is automatic on service start
# Database and collections are created dynamically

# Verify connection
pnpm start:dev
# Check logs for successful MongoDB connection
```

## Database Configuration

### Connection Strings

#### PostgreSQL Connection Strings
```bash
# Development
DATABASE_URL="postgresql://postgres:password@localhost:5432/database_name"

# Production
DATABASE_URL="postgresql://user:password@prod-host:5432/database_name?sslmode=require"

# Connection with SSL
DATABASE_URL="postgresql://user:password@host:5432/db?sslmode=require&sslcert=client-cert.pem&sslkey=client-key.pem&sslrootcert=ca-cert.pem"
```

#### MongoDB Connection Strings
```bash
# Development (single instance)
MONGODB_URI="mongodb://admin:secret@localhost:27017/announcements?authSource=admin"

# Development (replica set)
MONGODB_URI="mongodb://admin:secret@localhost:27017/announcements?authSource=admin&replicaSet=rs0"

# Production (replica set with SSL)
MONGODB_URI="mongodb://user:password@host1:27017,host2:27017,host3:27017/database?replicaSet=rs0&ssl=true&authSource=admin"
```

#### SQLite Connection Strings
```bash
# Development (file-based)
DATABASE_URL="file:./dev.db"

# In-memory (testing)
DATABASE_URL="file::memory:?cache=shared"
```

### Environment Variables by Service

#### Users Service (.env)
```bash
# Database
DATABASE_URL="postgresql://postgres:password@localhost:5432/lebonplan_users"

# Service Configuration
SERVICE_NAME=users-service
SERVICE_VERSION=1.0.0
PORT=3002

# Authentication (DVerify)
DVERIFY_API_KEY=your-dverify-key
DVERIFY_API_URL=https://api.dverify.com

# Kafka
KAFKA_CLIENT_ID=users-service
KAFKA_BROKERS=localhost:9092
KAFKA_GROUP_ID=users-group
```

#### Announcements Service (.env)
```bash
# Database
MONGODB_URI="mongodb://admin:secret@localhost:27017/announcements?authSource=admin&replicaSet=rs0"

# Search
ELASTICSEARCH_NODE=http://localhost:9200
ELASTICSEARCH_INDEX=announcements

# Service Configuration
SERVICE_NAME=announcements-service
SERVICE_VERSION=1.0.0
PORT=3001

# File Storage
MINIO_ENDPOINT=localhost:9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
MINIO_BUCKET=announcements
```

#### Escrow Sales Service (.env)
```bash
# Database (Development - SQLite)
DATABASE_URL="file:./dev.db"

# Database (Production - PostgreSQL)
# DATABASE_URL="postgresql://postgres:password@localhost:5432/lebonplan_escrow"

# Service Configuration
SERVICE_NAME=escrow-sales-service
SERVICE_VERSION=1.0.0
PORT=3003

# External Service URLs
ANNOUNCEMENTS_SERVICE_URL=http://localhost:3001
USERS_SERVICE_URL=http://localhost:3002
PAYMENTS_SERVICE_URL=http://localhost:3005

# Kafka
KAFKA_CLIENT_ID=escrow-sales-service
KAFKA_BROKERS=localhost:9092
KAFKA_GROUP_ID=escrow-group
```

## Development Environment Issues and Solutions

### MongoDB Replica Set Setup (Windows)

#### Problem
MongoDB in Docker with replica set configuration on Windows can cause connection issues:
- Prisma (local) tries to connect to `127.0.0.1`
- MongoDB in Docker uses hostname `mongodb`
- mongo-express (Docker) must use Docker network hostname

#### Solution

##### 1. Windows Hosts File Configuration
Add to `C:\Windows\System32\drivers\etc\hosts` (requires administrator privileges):
```
127.0.0.1 mongodb
```

##### 2. Connection String Configuration
```bash
# For local services (after hosts file modification)
MONGODB_URI="mongodb://admin:secret@mongodb:27017/announcements?authSource=admin&replicaSet=rs0"

# Alternative: Use IP address directly
MONGODB_URI="mongodb://admin:secret@127.0.0.1:27017/announcements?authSource=admin&replicaSet=rs0"
```

##### 3. Docker Compose Configuration
```yaml
# In compose.yml
services:
  mongodb:
    container_name: mongodb
    hostname: mongodb
    # ... other configuration
```

#### Connection Matrix

| Service                | Connection Hostname                         | Reasoning                   |
| ---------------------- | ------------------------------------------- | --------------------------- |
| Local Prisma/NestJS    | `mongodb` (with hosts entry) or `127.0.0.1` | Windows hostname resolution |
| mongo-express (Docker) | `mongodb`                                   | Docker internal network     |
| Production services    | Actual hostname/IP                          | Production environment      |

### Common Database Issues

#### PostgreSQL Connection Issues

##### Issue: Connection Refused
```bash
# Check if PostgreSQL is running
docker-compose ps postgres

# Check PostgreSQL logs
docker-compose logs postgres

# Restart PostgreSQL
docker-compose restart postgres
```

##### Issue: Database Does Not Exist
```bash
# Create database manually
docker-compose exec postgres createdb -U postgres database_name

# Or reset and recreate
pnpm db:reset
pnpm db:setup
```

##### Issue: Migration Failures
```bash
# Reset database state
cd services/[service-name]
pnpm prisma:db:reset

# Generate fresh client
pnpm prisma:generate

# Run migrations
pnpm prisma:migrate:dev
```

#### MongoDB Connection Issues

##### Issue: Replica Set Not Initialized
```bash
# Connect to MongoDB and initialize replica set
docker-compose exec mongodb mongosh --username admin --password secret

# In MongoDB shell:
rs.initiate({
  _id: "rs0",
  members: [
    { _id: 0, host: "mongodb:27017" }
  ]
})

# Verify replica set status
rs.status()
```

##### Issue: Authentication Failed
```bash
# Verify credentials in connection string
MONGODB_URI="mongodb://admin:secret@localhost:27017/announcements?authSource=admin"

# Check MongoDB logs
docker-compose logs mongodb

# Reset MongoDB container if needed
docker-compose stop mongodb
docker-compose rm mongodb
docker-compose up -d mongodb
```

#### SQLite Issues (Development)

##### Issue: Database Locked
```bash
# Close all connections to database
pkill -f "prisma"

# Remove lock files
rm -f services/escrow-sales-service/*.db-*

# Restart service
pnpm dev:escrow
```

##### Issue: Corruption
```bash
# Remove database file (development only)
rm services/escrow-sales-service/dev.db

# Recreate database
cd services/escrow-sales-service
pnpm prisma:migrate:dev
```

## Database Management

### Migrations

#### PostgreSQL Services (Prisma)
```bash
# Create new migration
cd services/[service-name]
pnpm prisma:migrate:dev --name [migration-name]

# Apply migrations in production
pnpm prisma:migrate:deploy

# Reset database (development only)
pnpm prisma:migrate:reset
```

#### MongoDB Services (Mongoose)
```bash
# MongoDB migrations are handled programmatically
# Schema changes are applied through application code
# Use versioned schema updates for production
```

### Database Administration

#### PostgreSQL Administration
```bash
# Access pgAdmin
open http://localhost:8889
# Login: admin@admin.com / admin

# Connect via command line
docker-compose exec postgres psql -U postgres -d [database_name]

# Backup database
docker-compose exec postgres pg_dump -U postgres [database_name] > backup.sql

# Restore database
docker-compose exec -T postgres psql -U postgres [database_name] < backup.sql
```

#### MongoDB Administration
```bash
# Access Mongo Express
open http://localhost:8081
# Login: admin / pass

# Connect via mongosh
docker-compose exec mongodb mongosh --username admin --password secret

# Backup database
docker-compose exec mongodb mongodump --username admin --password secret --authenticationDatabase admin --db announcements

# Restore database
docker-compose exec mongodb mongorestore --username admin --password secret --authenticationDatabase admin --db announcements /dump/announcements
```

### Database Seeding

#### Development Data Setup
```bash
# Seed all databases
pnpm db:seed

# Seed specific service
cd services/users-service
pnpm db:seed
```

#### Seed Script Example (Prisma)
```typescript
// prisma/seed.ts
import { PrismaClient } from '@generated/prisma';

const prisma = new PrismaClient();

async function main() {
  // Create test users
  const user = await prisma.user.create({
    data: {
      email: 'test@example.com',
      name: 'Test User',
      role: 'USER',
    },
  });

  console.log('Seeded user:', user);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

## Production Considerations

### Database Scaling

#### PostgreSQL Production Setup
```bash
# Connection pooling
DATABASE_URL="postgresql://user:password@host:5432/db?pgbouncer=true&pool_size=20"

# Read replicas
DATABASE_READ_URL="postgresql://user:password@read-replica:5432/db"
DATABASE_WRITE_URL="postgresql://user:password@primary:5432/db"

# SSL configuration
DATABASE_URL="postgresql://user:password@host:5432/db?sslmode=require&sslcert=client.crt&sslkey=client.key&sslrootcert=ca.crt"
```

#### MongoDB Production Setup
```bash
# Replica set with multiple nodes
MONGODB_URI="mongodb://user:password@host1:27017,host2:27017,host3:27017/db?replicaSet=rs0&ssl=true&authSource=admin"

# Read preferences
MONGODB_URI="mongodb://user:password@host:27017/db?readPreference=secondaryPreferred"
```

### Backup Strategies

#### Automated Backups
```bash
# PostgreSQL automated backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
docker-compose exec postgres pg_dump -U postgres database_name > backup_${DATE}.sql
aws s3 cp backup_${DATE}.sql s3://backups/postgres/

# MongoDB automated backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
docker-compose exec mongodb mongodump --username admin --password secret --authenticationDatabase admin --out /tmp/backup_${DATE}
aws s3 sync /tmp/backup_${DATE} s3://backups/mongodb/
```

### Monitoring and Performance

#### PostgreSQL Monitoring
```sql
-- Check connection count
SELECT count(*) FROM pg_stat_activity;

-- Check slow queries
SELECT query, mean_time, calls FROM pg_stat_statements ORDER BY mean_time DESC LIMIT 10;

-- Check database size
SELECT pg_size_pretty(pg_database_size('database_name'));
```

#### MongoDB Monitoring
```javascript
// Check database statistics
db.stats()

// Check collection statistics
db.collection.stats()

// Check current operations
db.currentOp()
```

## Troubleshooting Reference

### Connection Testing

#### PostgreSQL Connection Test
```bash
# Test connection from command line
psql "postgresql://postgres:password@localhost:5432/database_name" -c "SELECT version();"

# Test from Node.js
node -e "
const { Client } = require('pg');
const client = new Client('postgresql://postgres:password@localhost:5432/database_name');
client.connect().then(() => console.log('Connected')).catch(console.error);
"
```

#### MongoDB Connection Test
```bash
# Test connection from command line
mongosh "mongodb://admin:secret@localhost:27017/announcements?authSource=admin"

# Test from Node.js
node -e "
const { MongoClient } = require('mongodb');
MongoClient.connect('mongodb://admin:secret@localhost:27017/announcements?authSource=admin')
  .then(() => console.log('Connected')).catch(console.error);
"
```

### Log Analysis

#### Database Error Patterns
```bash
# PostgreSQL connection errors
docker-compose logs postgres | grep -i "connection\|error\|fatal"

# MongoDB authentication errors
docker-compose logs mongodb | grep -i "auth\|error\|failed"

# Application database errors
tail -f services/*/logs/service.log | grep -i "database\|prisma\|mongoose"
```

## Related Documentation

- [Development Setup Guide](./development-setup.md)
- [Deployment Guide](./deployment-guide.md)
- [System Architecture](../01-architecture/system-architecture.md)

---

**Status**: Current and validated
**Last Updated**: 2025-06-20
**Next Review**: When database configurations change