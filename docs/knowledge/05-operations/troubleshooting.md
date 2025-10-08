# Troubleshooting Guide

## Overview

This comprehensive troubleshooting guide covers common issues encountered when developing, deploying, and maintaining the LeBonPlan microservices platform. It provides practical solutions for dependency issues, service startup problems, database connectivity, and performance optimization.

## Development Environment Issues

### PNPM and Dependency Management

#### Problem: Dependency Installation Failures

**Symptoms:**
- `pnpm install` fails with registry errors
- Module resolution errors
- Workspace dependency conflicts

**Solutions:**

```bash
# Clear PNPM cache and reinstall
pnpm store prune
rm -rf node_modules
pnpm install

# Force registry refresh
pnpm install --force

# Check for conflicting lockfiles
rm -f package-lock.json yarn.lock
pnpm install
```

**Prevention:**
- Always use `pnpm` instead of `npm` or `yarn`
- Commit `pnpm-lock.yaml` to version control
- Use `workspace:*` protocol for internal packages

#### Problem: Build Cache Issues

**Symptoms:**
- Stale build outputs
- Turborepo cache corruption
- Inconsistent build results

**Solutions:**

```bash
# Clear Turborepo cache
pnpm dlx turbo clean

# Full clean and rebuild
rm -rf node_modules dist .turbo
pnpm install
pnpm build

# Clear specific service cache
pnpm dlx turbo clean --filter=service-name
```

### Node.js and TypeScript Issues

#### Problem: TypeScript Compilation Errors

**Symptoms:**
- `tsc` compilation failures
- Module not found errors
- Type declaration conflicts

**Solutions:**

```bash
# Check TypeScript configuration
npx tsc --showConfig

# Regenerate type definitions
pnpm build:shared
pnpm --filter=service-name build

# Check path mapping
npx tsc --traceResolution
```

**Common Fixes:**
- Ensure shared packages are built before services
- Verify `tsconfig.json` path mappings
- Check for circular dependencies

#### Problem: Node.js Memory Issues

**Symptoms:**
- "JavaScript heap out of memory" errors
- Slow build processes
- Development server crashes

**Solutions:**

```bash
# Increase Node.js memory limit
export NODE_OPTIONS="--max-old-space-size=4096"

# Or set in package.json scripts
"dev": "NODE_OPTIONS='--max-old-space-size=4096' nest start --watch"

# Monitor memory usage
node --expose-gc --inspect your-app.js
```

## Database Connectivity Issues

### MongoDB Connection Problems

#### Problem: Replica Set Connection Failures

**Symptoms:**
- "MongoServerSelectionError" exceptions
- Connection timeouts
- Authentication failures

**Solutions:**

**Windows Development Environment:**
1. Add hostname mapping to Windows hosts file:
   ```
   # Add to C:\Windows\System32\drivers\etc\hosts
   127.0.0.1 mongodb
   ```

2. Use correct connection string format:
   ```typescript
   // For local development
   const mongoUri = 'mongodb://admin:secret@mongodb:27017/database?authSource=admin&replicaSet=rs0';
   
   // Alternative with localhost
   const mongoUri = 'mongodb://admin:secret@127.0.0.1:27017/database?authSource=admin&replicaSet=rs0';
   ```

3. Verify Docker container status:
   ```bash
   docker ps | grep mongodb
   docker logs mongodb
   ```

**Connection String Reference:**
| Service Location | MongoDB URI Format |
|------------------|-------------------|
| Local (outside Docker) | `mongodb://admin:secret@mongodb:27017/db?authSource=admin&replicaSet=rs0` |
| Docker container | `mongodb://admin:secret@mongodb:27017/db?authSource=admin&replicaSet=rs0` |
| mongo-express | `mongodb://admin:secret@mongodb:27017/?replicaSet=rs0` |

#### Problem: Database Authentication Issues

**Symptoms:**
- Authentication failed errors
- Permission denied exceptions
- User not found errors

**Solutions:**

```bash
# Check MongoDB container logs
docker logs mongodb

# Connect to MongoDB directly
docker exec -it mongodb mongosh -u admin -p secret --authenticationDatabase admin

# Verify user permissions
db.runCommand({usersInfo: "admin"})

# Create database user if needed
use your_database
db.createUser({
  user: "service_user",
  pwd: "service_password",
  roles: [{ role: "readWrite", db: "your_database" }]
})
```

### PostgreSQL Connection Problems

#### Problem: Connection Pool Exhaustion

**Symptoms:**
- "Connection pool exhausted" errors
- Long database query times
- Service timeouts

**Solutions:**

```typescript
// Increase connection pool size in Prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
  connectionLimit = 20
}

// Or via environment variable
DATABASE_URL="postgresql://user:pass@host:5432/db?connection_limit=20&pool_timeout=20"
```

**Monitoring:**
```bash
# Check active connections
docker exec -it postgresql psql -U lebonplan -d lebonplan -c "SELECT count(*) FROM pg_stat_activity;"

# Monitor connection pool
docker logs service-name | grep "connection pool"
```

#### Problem: Database Migration Issues

**Symptoms:**
- Migration failures
- Schema drift
- Data inconsistencies

**Solutions:**

```bash
# Check migration status
pnpm --filter=service-name prisma migrate status

# Reset development database
pnpm --filter=service-name prisma migrate reset

# Generate and apply migrations
pnpm --filter=service-name prisma migrate dev --name migration_name

# Deploy to production
pnpm --filter=service-name prisma migrate deploy
```

### SQLite (Development) Issues

#### Problem: Database Lock Errors

**Symptoms:**
- "Database is locked" errors
- Connection timeout
- File permission issues

**Solutions:**

```bash
# Check for running processes
lsof | grep database.db

# Reset database
rm -f prisma/dev.db*
pnpm db:setup:escrow

# Verify file permissions
chmod 664 prisma/dev.db
```

## Service Startup and Runtime Issues

### Port Conflicts

#### Problem: Port Already in Use

**Symptoms:**
- "EADDRINUSE" errors
- Service startup failures
- Connection refused errors

**Solutions:**

```bash
# Find process using port
lsof -i :3000
netstat -tulpn | grep :3000

# Kill process on port
kill -9 $(lsof -ti:3000)

# Use different port
PORT=3001 pnpm dev:service-name
```

**Port Configuration:**
- api-gateway: 3000
- users-service: 3001
- announcements-service: 3002
- escrow-sales-service: 3003
- notifications-service: 3004
- payments-service: 3005
- logistics-service: 3006

### Service Discovery Issues

#### Problem: Consul Registration Failures

**Symptoms:**
- Services not visible in Consul UI
- Service discovery errors
- Health check failures

**Solutions:**

```bash
# Check Consul status
docker logs consul-server

# Verify Consul connectivity
curl http://localhost:8500/v1/status/leader

# Check service registration
curl http://localhost:8500/v1/agent/services

# Manual service registration
curl -X PUT http://localhost:8500/v1/agent/service/register \
  -d '{
    "Name": "service-name",
    "Port": 3001,
    "Check": {
      "HTTP": "http://localhost:3001/health",
      "Interval": "10s"
    }
  }'
```

**Health Check Endpoints:**
All services should implement:
```typescript
@Get('/health')
healthCheck() {
  return { status: 'ok', timestamp: new Date().toISOString() };
}
```

### Memory and Performance Issues

#### Problem: High Memory Usage

**Symptoms:**
- Gradual memory increase
- Service crashes
- Slow response times

**Solutions:**

```bash
# Monitor memory usage
docker stats

# Node.js memory profiling
node --inspect --inspect-brk=0.0.0.0:9229 dist/main.js

# Check for memory leaks
node --trace-warnings --trace-deprecation dist/main.js
```

**Memory Optimization:**
```typescript
// Implement proper cleanup
export class SomeService implements OnModuleDestroy {
  async onModuleDestroy() {
    // Clean up resources
    await this.cleanup();
  }
}

// Use object pooling for high-frequency operations
// Implement proper caching strategies
// Monitor and limit collection sizes
```

#### Problem: Slow Database Queries

**Symptoms:**
- High response times
- Database timeout errors
- CPU usage spikes

**Solutions:**

```typescript
// Enable Prisma query logging
const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error'],
});

// Add database indexes
// In Prisma schema
model User {
  id       String @id @default(cuid())
  email    String @unique
  name     String
  
  @@index([email])
  @@index([name])
}

// Optimize queries
// Use select to limit fields
const users = await prisma.user.findMany({
  select: {
    id: true,
    email: true,
    name: true,
  },
  where: {
    active: true,
  },
  take: 100,
});
```

## Message Broker Issues

### Kafka Connection Problems

#### Problem: Kafka Producer/Consumer Failures

**Symptoms:**
- Message publishing failures
- Consumer group lag
- Connection timeouts

**Solutions:**

```bash
# Check Kafka container status
docker logs kafka
docker logs zookeeper

# List topics
docker exec -it kafka kafka-topics --bootstrap-server localhost:9092 --list

# Check consumer groups
docker exec -it kafka kafka-consumer-groups --bootstrap-server localhost:9092 --list

# Monitor consumer lag
docker exec -it kafka kafka-consumer-groups --bootstrap-server localhost:9092 --describe --group group-name
```

**Configuration Check:**
```typescript
// Verify Kafka configuration
const kafkaConfig = {
  clientId: process.env.KAFKA_CLIENT_ID || 'service-name',
  brokers: (process.env.KAFKA_BROKERS || '127.0.0.1:9092').split(','),
  groupId: process.env.KAFKA_GROUP_ID || 'service-group',
  retry: {
    retries: 3,
    initialRetryTime: 1000,
  },
};
```

#### Problem: Message Processing Errors

**Symptoms:**
- Messages stuck in queue
- Processing failures
- Dead letter queue accumulation

**Solutions:**

```typescript
// Implement proper error handling
@EventPattern('event.name')
async handleEvent(@Payload() message: KafkaMessage, @Ctx() context: KafkaContext) {
  try {
    await this.processMessage(message);
    // Acknowledge message
    context.getMessage().ack();
  } catch (error) {
    this.logger.error('Message processing failed', error);
    // Implement retry logic or dead letter queue
    if (this.shouldRetry(error)) {
      throw error; // Will be retried
    } else {
      // Send to dead letter queue
      await this.sendToDeadLetterQueue(message);
      context.getMessage().ack();
    }
  }
}
```

## Network and Connectivity Issues

### Docker Network Problems

#### Problem: Inter-Service Communication Failures

**Symptoms:**
- Connection refused between services
- DNS resolution failures
- Timeout errors

**Solutions:**

```bash
# Check Docker network
docker network ls
docker network inspect lebonplan

# Test connectivity between containers
docker exec -it service1 ping service2
docker exec -it service1 curl http://service2:port/health

# Verify service discovery
docker exec -it service1 nslookup service2
```

#### Problem: External Service Access

**Symptoms:**
- Cannot reach external APIs
- DNS resolution failures
- Firewall blocking

**Solutions:**

```bash
# Test external connectivity
docker exec -it service curl -I https://external-api.com

# Check DNS resolution
docker exec -it service nslookup external-api.com

# Verify proxy settings
echo $HTTP_PROXY
echo $HTTPS_PROXY
```

### Load Balancing Issues

#### Problem: Uneven Load Distribution

**Symptoms:**
- Some services overloaded
- Inconsistent response times
- Resource utilization imbalance

**Solutions:**

```typescript
// Implement health-aware load balancing
const healthyServices = await this.consul.health.service({
  service: 'service-name',
  passing: true,
});

// Use circuit breaker pattern
class CircuitBreaker {
  private failures = 0;
  private lastFailureTime = 0;
  private state = 'CLOSED'; // CLOSED, OPEN, HALF_OPEN

  async call(fn: Function) {
    if (this.state === 'OPEN') {
      if (Date.now() - this.lastFailureTime > this.timeout) {
        this.state = 'HALF_OPEN';
      } else {
        throw new Error('Circuit breaker is OPEN');
      }
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }
}
```

## Monitoring and Observability Issues

### Logging Problems

#### Problem: Missing or Inconsistent Logs

**Symptoms:**
- No correlation between service logs
- Missing context information
- Inconsistent log formats

**Solutions:**

```typescript
// Ensure correlation ID propagation
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const correlationId = request.headers['x-correlation-id'] || uuidv4();
    
    // Set correlation ID in logger
    const logger = this.loggerService.create({ correlationId });
    
    return next.handle().pipe(
      tap(() => logger.logResponse(context)),
      catchError((error) => {
        logger.logError(error);
        throw error;
      })
    );
  }
}
```

#### Problem: Log Volume and Performance

**Symptoms:**
- Disk space issues
- High I/O usage
- Slow log processing

**Solutions:**

```typescript
// Implement log levels and rotation
const loggerConfig = {
  level: process.env.LOG_LEVEL || 'info',
  enableConsole: process.env.NODE_ENV !== 'production',
  enableFile: process.env.NODE_ENV === 'production',
  maxFiles: 5,
  maxSize: '10m',
};

// Use structured logging
logger.info('User action', {
  userId: user.id,
  action: 'login',
  timestamp: new Date(),
  metadata: {
    ip: request.ip,
    userAgent: request.headers['user-agent'],
  },
});
```

### Health Check Failures

#### Problem: False Positive Health Checks

**Symptoms:**
- Services marked unhealthy when functional
- Frequent service restarts
- Load balancer removing healthy instances

**Solutions:**

```typescript
// Implement comprehensive health checks
@Get('/health')
async healthCheck(): Promise<HealthCheckResponse> {
  const results = await Promise.allSettled([
    this.checkDatabase(),
    this.checkExternalServices(),
    this.checkMessageBroker(),
  ]);

  const healthy = results.every(result => result.status === 'fulfilled');

  return {
    status: healthy ? 'healthy' : 'unhealthy',
    checks: {
      database: results[0].status === 'fulfilled',
      externalServices: results[1].status === 'fulfilled',
      messageBroker: results[2].status === 'fulfilled',
    },
    timestamp: new Date().toISOString(),
  };
}
```

## Security Issues

### Authentication and Authorization

#### Problem: DVerify Integration Failures

**Symptoms:**
- Authentication timeouts
- Invalid token errors
- Authorization failures

**Solutions:**

```typescript
// Implement retry logic for DVerify
class DVerifyService {
  async validateToken(token: string, retries = 3) {
    for (let i = 0; i < retries; i++) {
      try {
        const result = await this.dverifyClient.validate(token);
        return result;
      } catch (error) {
        if (i === retries - 1) throw error;
        await this.delay(1000 * Math.pow(2, i)); // Exponential backoff
      }
    }
  }
}

// Add proper error handling
@UseGuards(DVerifyGuard)
@Controller('protected')
export class ProtectedController {
  @Get()
  async getData(@Request() req) {
    try {
      return await this.service.getData(req.user);
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        this.logger.warn('Unauthorized access attempt', { userId: req.user?.id });
      }
      throw error;
    }
  }
}
```

## Performance Optimization

### Database Performance

#### Problem: Slow Query Performance

**Solutions:**

```sql
-- Add appropriate indexes
CREATE INDEX idx_user_email ON users(email);
CREATE INDEX idx_order_status ON orders(status);
CREATE INDEX idx_created_at ON orders(created_at);

-- Optimize queries
-- Instead of:
SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC;

-- Use:
SELECT id, status, total, created_at FROM orders 
WHERE user_id = ? 
ORDER BY created_at DESC 
LIMIT 10;
```

#### Problem: N+1 Query Issues

**Solutions:**

```typescript
// Use Prisma include/select to optimize
const ordersWithItems = await prisma.order.findMany({
  include: {
    items: {
      include: {
        product: true,
      },
    },
  },
  where: { userId },
});

// Or use separate queries with batching
const orders = await prisma.order.findMany({ where: { userId } });
const orderIds = orders.map(o => o.id);
const items = await prisma.orderItem.findMany({
  where: { orderId: { in: orderIds } },
  include: { product: true },
});
```

### Application Performance

#### Problem: Memory Leaks

**Solutions:**

```typescript
// Implement proper cleanup
export class ResourceManager implements OnModuleDestroy {
  private timers: NodeJS.Timeout[] = [];
  private subscriptions: any[] = [];

  async onModuleDestroy() {
    // Clear timers
    this.timers.forEach(timer => clearTimeout(timer));
    
    // Unsubscribe from observables
    this.subscriptions.forEach(sub => sub.unsubscribe());
    
    // Close database connections
    await this.prisma.$disconnect();
  }
}

// Monitor memory usage
process.on('warning', (warning) => {
  console.warn(warning.name, warning.message, warning.stack);
});
```

## Emergency Procedures

### Service Recovery

#### Immediate Actions for Service Failures

1. **Check Service Status**
   ```bash
   docker ps | grep service-name
   docker logs --tail=50 service-name
   ```

2. **Restart Failed Services**
   ```bash
   docker restart service-name
   # Or using docker-compose
   docker-compose restart service-name
   ```

3. **Check Dependencies**
   ```bash
   curl http://localhost:8500/v1/health
   curl http://localhost:5432 # PostgreSQL
   curl http://localhost:27017 # MongoDB
   curl http://localhost:9092 # Kafka
   ```

4. **Scale if Needed**
   ```bash
   docker-compose up -d --scale service-name=3
   ```

### Data Recovery

#### Database Recovery Procedures

1. **PostgreSQL Recovery**
   ```bash
   # Check database status
   docker exec -it postgresql pg_isready
   
   # Restore from backup
   docker exec -it postgresql pg_restore -U lebonplan -d lebonplan /backup/latest.dump
   ```

2. **MongoDB Recovery**
   ```bash
   # Check replica set status
   docker exec -it mongodb mongosh --eval "rs.status()"
   
   # Restore from backup
   docker exec -it mongodb mongorestore --drop /backup/
   ```

### Communication Procedures

#### Incident Response

1. **Notify Team**
   - Send alert to development team
   - Update status page if available
   - Document incident start time

2. **Assess Impact**
   - Identify affected services
   - Determine user impact
   - Estimate recovery time

3. **Implement Fix**
   - Apply immediate workaround
   - Implement permanent fix
   - Test thoroughly

4. **Post-Incident**
   - Document root cause
   - Update monitoring/alerting
   - Conduct retrospective

## Preventive Measures

### Monitoring Setup

```typescript
// Implement comprehensive monitoring
@Injectable()
export class MonitoringService {
  async checkSystemHealth() {
    const checks = {
      database: await this.checkDatabase(),
      cache: await this.checkRedis(),
      messageQueue: await this.checkKafka(),
      externalServices: await this.checkExternalServices(),
    };

    const healthy = Object.values(checks).every(Boolean);
    
    if (!healthy) {
      await this.sendAlert('System health check failed', checks);
    }

    return { healthy, checks };
  }
}
```

### Automated Testing

```bash
# Set up automated testing pipeline
pnpm test:unit
pnpm test:integration
pnpm test:e2e

# Performance testing
pnpm test:load
pnpm test:stress
```

### Documentation Maintenance

- Keep troubleshooting guide updated
- Document new issues and solutions
- Maintain runbooks for common procedures
- Update team knowledge base regularly