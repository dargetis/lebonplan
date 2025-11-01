# System Monitoring and Observability

## Overview

This document outlines the monitoring, observability, and system health management strategies for the LeBonPlan microservices platform. It covers logging patterns, health checks, metrics collection, distributed tracing, and performance monitoring approaches.

## Logging Strategy

### Structured Logging Architecture

The platform uses Winston-based structured logging with correlation IDs for distributed tracing across microservices.

#### Core Logging Service Implementation

```typescript
@Injectable({ scope: Scope.TRANSIENT })
export class LoggerService {
  private logger: winston.Logger;
  private context: LogContext;

  constructor(config: LoggerConfig) {
    this.logger = this.createLogger(config);
    this.context = {
      correlationId: uuidv4(),
      service: config.service
    };
  }

  private createLogger(config: LoggerConfig): winston.Logger {
    const formats = [
      winston.format.timestamp(),
      winston.format.errors({ stack: true }),
      winston.format.json()
    ];

    const transports: winston.transport[] = [];

    // Console transport for development
    if (config.enableConsole) {
      transports.push(
        new winston.transports.Console({
          format: winston.format.combine(...formats, winston.format.colorize()),
          level: config.level
        })
      );
    }

    // File transport for production
    if (config.enableFile && config.filePath) {
      transports.push(
        new winston.transports.File({
          filename: config.filePath,
          format: winston.format.combine(...formats),
          level: config.level,
          maxFiles: 5,
          maxSize: '10m'
        })
      );
    }

    return winston.createLogger({
      level: config.level,
      format: winston.format.combine(...formats),
      transports,
      defaultMeta: { service: config.service }
    });
  }
}
```

#### Correlation ID Propagation

```typescript
@Injectable()
export class CorrelationInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const correlationId = request.headers['x-correlation-id'] || uuidv4();
    
    // Set correlation ID in request
    request.correlationId = correlationId;
    
    // Propagate to logger
    const logger = context.getHandler().logger;
    if (logger && logger.setCorrelationId) {
      logger.setCorrelationId(correlationId);
    }

    return next.handle().pipe(
      tap(() => {
        const response = context.switchToHttp().getResponse();
        response.setHeader('x-correlation-id', correlationId);
      })
    );
  }
}
```

### Logging Patterns

#### HTTP Request/Response Logging

```typescript
@Injectable()
export class HttpLoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: LoggerService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const startTime = Date.now();

    // Log incoming request
    this.logger.logRequest(
      request.method,
      request.path,
      request.ip,
      request.headers['user-agent']
    );

    return next.handle().pipe(
      tap(() => {
        const response = context.switchToHttp().getResponse();
        const duration = Date.now() - startTime;
        
        this.logger.logResponse(response.statusCode, duration);
      }),
      catchError((error) => {
        const duration = Date.now() - startTime;
        this.logger.error(`HTTP Request failed: ${request.method} ${request.path}`, error, {
          duration,
          statusCode: error.status || 500
        });
        throw error;
      })
    );
  }
}
```

#### Use Case Logging

```typescript
@Injectable()
export class CreateEntityUseCase {
  constructor(private readonly logger: LoggerService) {}

  async execute(command: CreateEntityCommand): Promise<Result<CreateEntityResponse>> {
    const startTime = Date.now();
    
    this.logger.logUseCaseStart('CreateEntityUseCase', {
      entityId: command.entityId,
      correlationId: this.logger.getCorrelationId()
    });

    try {
      // Business logic execution
      const result = await this.performBusinessLogic(command);
      
      const duration = Date.now() - startTime;
      this.logger.logUseCaseEnd('CreateEntityUseCase', true, duration, {
        entityId: result.entityId,
        success: true
      });

      return Result.success(result);
    } catch (error) {
      const duration = Date.now() - startTime;
      this.logger.logUseCaseEnd('CreateEntityUseCase', false, duration);
      
      if (error instanceof DomainError) {
        this.logger.warn(`Domain error in CreateEntityUseCase: ${error.message}`, {
          errorType: error.constructor.name,
          entityId: command.entityId
        });
      } else {
        this.logger.error('Unexpected error in CreateEntityUseCase', error as Error);
      }
      
      return Result.failure(error.message);
    }
  }
}
```

#### Kafka Event Logging

```typescript
@Injectable()
export class KafkaProducerService {
  constructor(private readonly logger: LoggerService) {}

  async sendEvent(topic: string, payload: any, correlationId?: string): Promise<void> {
    const eventCorrelationId = correlationId || this.logger.getCorrelationId();
    
    this.logger.logKafkaEvent('SEND', topic, {
      correlationId: eventCorrelationId,
      payloadSize: JSON.stringify(payload).length
    });

    try {
      await this.producer.send({
        topic,
        messages: [{
          value: JSON.stringify(payload),
          headers: {
            correlationId: eventCorrelationId,
            timestamp: Date.now().toString()
          }
        }]
      });

      this.logger.info(`Kafka event sent successfully`, {
        topic,
        correlationId: eventCorrelationId
      });
    } catch (error) {
      this.logger.error(`Failed to send Kafka event`, error, {
        topic,
        correlationId: eventCorrelationId
      });
      throw error;
    }
  }
}

@EventPattern('business.entity.created')
async handleEntityCreated(@Payload() message: KafkaMessage, @Ctx() context: KafkaContext) {
  const correlationId = message.headers?.correlationId || uuidv4();
  this.logger.setCorrelationId(correlationId);
  
  this.logger.logKafkaEvent('RECEIVE', 'business.entity.created', {
    correlationId,
    messageId: message.id
  });

  try {
    await this.processEntityCreated(message.payload);
    
    this.logger.info('Kafka event processed successfully', {
      eventType: 'business.entity.created',
      correlationId
    });
  } catch (error) {
    this.logger.error('Failed to process Kafka event', error, {
      eventType: 'business.entity.created',
      correlationId
    });
    throw error;
  }
}
```

### Log Level Configuration

```typescript
// Environment-based log level configuration
const loggerConfig: LoggerConfig = {
  service: process.env.SERVICE_NAME || 'unknown-service',
  level: (process.env.LOG_LEVEL as LogLevel) || 'info',
  enableConsole: process.env.NODE_ENV !== 'production',
  enableFile: process.env.NODE_ENV === 'production',
  filePath: process.env.LOG_FILE_PATH || './logs/app.log'
};

// Log levels by environment
const LOG_LEVELS = {
  development: 'debug',
  test: 'warn',
  staging: 'info',
  production: 'warn'
};
```

## Health Check Implementation

### Service Health Checks

```typescript
@Controller('health')
export class HealthController {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly redisService: RedisService,
    private readonly kafkaService: KafkaService,
    private readonly logger: LoggerService
  ) {}

  @Get()
  async healthCheck(): Promise<HealthCheckResponse> {
    const startTime = Date.now();
    const checks = await this.performHealthChecks();
    const duration = Date.now() - startTime;

    const overall = Object.values(checks).every(check => check.status === 'healthy');
    const status = overall ? 'healthy' : 'unhealthy';

    this.logger.info('Health check completed', {
      status,
      duration,
      checks: Object.keys(checks).reduce((acc, key) => {
        acc[key] = checks[key].status;
        return acc;
      }, {})
    });

    return {
      status,
      timestamp: new Date().toISOString(),
      duration,
      checks,
      service: process.env.SERVICE_NAME || 'unknown'
    };
  }

  private async performHealthChecks(): Promise<Record<string, HealthCheck>> {
    const checks = await Promise.allSettled([
      this.checkDatabase(),
      this.checkRedis(),
      this.checkKafka(),
      this.checkExternalServices()
    ]);

    return {
      database: this.formatHealthCheck('database', checks[0]),
      cache: this.formatHealthCheck('cache', checks[1]),
      messageQueue: this.formatHealthCheck('messageQueue', checks[2]),
      externalServices: this.formatHealthCheck('externalServices', checks[3])
    };
  }

  private async checkDatabase(): Promise<void> {
    // For Prisma
    await this.databaseService.prisma.$queryRaw`SELECT 1`;
    
    // For MongoDB
    await this.databaseService.mongoose.connection.db.admin().ping();
  }

  private async checkRedis(): Promise<void> {
    await this.redisService.ping();
  }

  private async checkKafka(): Promise<void> {
    await this.kafkaService.admin.fetchMetadata({ timeout: 5000 });
  }

  private async checkExternalServices(): Promise<void> {
    // Check critical external dependencies
    const healthChecks = [
      fetch('http://external-service/health', { timeout: 5000 }),
      // Add other external service checks
    ];

    await Promise.all(healthChecks);
  }

  private formatHealthCheck(name: string, result: PromiseSettledResult<any>): HealthCheck {
    if (result.status === 'fulfilled') {
      return {
        status: 'healthy',
        timestamp: new Date().toISOString()
      };
    } else {
      return {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: result.reason.message
      };
    }
  }
}
```

### Consul Health Integration

```typescript
@Injectable()
export class ConsulHealthService {
  constructor(
    private readonly consul: Consul,
    private readonly logger: LoggerService
  ) {}

  async registerService(): Promise<void> {
    const serviceConfig = {
      name: process.env.SERVICE_NAME,
      id: `${process.env.SERVICE_NAME}-${process.env.INSTANCE_ID}`,
      address: process.env.SERVICE_HOST || 'localhost',
      port: parseInt(process.env.PORT || '3000'),
      check: {
        name: `${process.env.SERVICE_NAME}-health`,
        http: `http://${process.env.SERVICE_HOST || 'localhost'}:${process.env.PORT || '3000'}/health`,
        interval: '10s',
        timeout: '5s',
        deregistercriticalserviceafter: '60s',
        notes: 'Health check for microservice'
      },
      tags: [
        'microservice',
        process.env.NODE_ENV || 'development',
        `version-${process.env.SERVICE_VERSION || '1.0.0'}`
      ]
    };

    try {
      await this.consul.agent.service.register(serviceConfig);
      this.logger.info('Service registered with Consul', {
        serviceId: serviceConfig.id,
        serviceName: serviceConfig.name
      });
    } catch (error) {
      this.logger.error('Failed to register service with Consul', error);
      throw error;
    }
  }

  async deregisterService(): Promise<void> {
    const serviceId = `${process.env.SERVICE_NAME}-${process.env.INSTANCE_ID}`;
    
    try {
      await this.consul.agent.service.deregister(serviceId);
      this.logger.info('Service deregistered from Consul', { serviceId });
    } catch (error) {
      this.logger.error('Failed to deregister service from Consul', error);
    }
  }
}
```

## Metrics Collection

### Application Metrics

```typescript
@Injectable()
export class MetricsService {
  private readonly metrics = new Map<string, any>();
  private readonly counters = new Map<string, number>();
  private readonly timers = new Map<string, number[]>();

  constructor(private readonly logger: LoggerService) {}

  // Counter metrics
  incrementCounter(name: string, labels?: Record<string, string>): void {
    const key = this.getMetricKey(name, labels);
    this.counters.set(key, (this.counters.get(key) || 0) + 1);
  }

  // Timer metrics
  startTimer(name: string, labels?: Record<string, string>): string {
    const key = this.getMetricKey(name, labels);
    const timerId = `${key}-${Date.now()}-${Math.random()}`;
    
    if (!this.timers.has(key)) {
      this.timers.set(key, []);
    }
    
    this.timers.get(key)!.push(Date.now());
    return timerId;
  }

  endTimer(timerId: string, name: string, labels?: Record<string, string>): number {
    const key = this.getMetricKey(name, labels);
    const startTime = this.timers.get(key)?.pop();
    
    if (!startTime) {
      this.logger.warn('Timer not found', { timerId, name });
      return 0;
    }

    const duration = Date.now() - startTime;
    this.recordDuration(name, duration, labels);
    return duration;
  }

  // Business metrics
  recordBusinessMetric(name: string, value: number, labels?: Record<string, string>): void {
    const key = this.getMetricKey(name, labels);
    
    if (!this.metrics.has(key)) {
      this.metrics.set(key, []);
    }
    
    this.metrics.get(key).push({
      value,
      timestamp: Date.now()
    });

    this.logger.info('Business metric recorded', {
      metric: name,
      value,
      labels
    });
  }

  // Get all metrics
  getMetrics(): Record<string, any> {
    return {
      counters: Object.fromEntries(this.counters),
      metrics: Object.fromEntries(this.metrics),
      timestamp: new Date().toISOString()
    };
  }

  private getMetricKey(name: string, labels?: Record<string, string>): string {
    if (!labels) return name;
    
    const labelStr = Object.entries(labels)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`)
      .join(',');
      
    return `${name}{${labelStr}}`;
  }

  private recordDuration(name: string, duration: number, labels?: Record<string, string>): void {
    this.logger.debug('Duration recorded', {
      metric: name,
      duration,
      labels
    });
  }
}
```

### Use Case Metrics Decorator

```typescript
export function TrackMetrics(metricName?: string) {
  return function (target: any, propertyName: string, descriptor: PropertyDescriptor) {
    const method = descriptor.value;
    const name = metricName || `${target.constructor.name}.${propertyName}`;

    descriptor.value = async function (...args: any[]) {
      const metricsService: MetricsService = this.metricsService;
      const logger: LoggerService = this.logger;

      // Start timing
      const timerId = metricsService.startTimer(`${name}.duration`);
      metricsService.incrementCounter(`${name}.calls`);

      try {
        const result = await method.apply(this, args);
        
        // Record success
        metricsService.incrementCounter(`${name}.success`);
        const duration = metricsService.endTimer(timerId, `${name}.duration`);
        
        logger.debug('Use case executed successfully', {
          useCase: name,
          duration,
          success: true
        });

        return result;
      } catch (error) {
        // Record failure
        metricsService.incrementCounter(`${name}.failure`);
        metricsService.endTimer(timerId, `${name}.duration`);
        
        logger.error('Use case execution failed', error, {
          useCase: name,
          success: false
        });

        throw error;
      }
    };
  };
}

// Usage
@Injectable()
export class CreateOrderUseCase {
  constructor(
    private readonly metricsService: MetricsService,
    private readonly logger: LoggerService
  ) {}

  @TrackMetrics('order.creation')
  async execute(command: CreateOrderCommand): Promise<Result<Order>> {
    // Use case implementation
  }
}
```

### Database Performance Metrics

```typescript
@Injectable()
export class DatabaseMetricsService {
  constructor(
    private readonly metricsService: MetricsService,
    private readonly logger: LoggerService
  ) {}

  // Prisma middleware for query tracking
  createPrismaMiddleware() {
    return async (params: any, next: any) => {
      const startTime = Date.now();
      
      this.metricsService.incrementCounter('database.queries', {
        model: params.model,
        action: params.action
      });

      try {
        const result = await next(params);
        const duration = Date.now() - startTime;
        
        this.metricsService.recordBusinessMetric('database.query_duration', duration, {
          model: params.model,
          action: params.action,
          status: 'success'
        });

        if (duration > 1000) { // Log slow queries
          this.logger.warn('Slow database query detected', {
            model: params.model,
            action: params.action,
            duration,
            args: params.args
          });
        }

        return result;
      } catch (error) {
        const duration = Date.now() - startTime;
        
        this.metricsService.incrementCounter('database.errors', {
          model: params.model,
          action: params.action
        });

        this.metricsService.recordBusinessMetric('database.query_duration', duration, {
          model: params.model,
          action: params.action,
          status: 'error'
        });

        this.logger.error('Database query failed', error, {
          model: params.model,
          action: params.action,
          duration
        });

        throw error;
      }
    };
  }
}
```

## Distributed Tracing

### Cross-Service Tracing

```typescript
@Injectable()
export class TracingService {
  private traces = new Map<string, TraceContext>();

  startTrace(operation: string, correlationId?: string): TraceContext {
    const traceId = correlationId || uuidv4();
    const spanId = uuidv4();
    
    const context: TraceContext = {
      traceId,
      spanId,
      operation,
      startTime: Date.now(),
      spans: []
    };

    this.traces.set(traceId, context);
    return context;
  }

  addSpan(traceId: string, spanName: string, metadata?: any): string {
    const trace = this.traces.get(traceId);
    if (!trace) return '';

    const spanId = uuidv4();
    const span: Span = {
      spanId,
      name: spanName,
      startTime: Date.now(),
      metadata: metadata || {}
    };

    trace.spans.push(span);
    return spanId;
  }

  endSpan(traceId: string, spanId: string, metadata?: any): void {
    const trace = this.traces.get(traceId);
    if (!trace) return;

    const span = trace.spans.find(s => s.spanId === spanId);
    if (span) {
      span.endTime = Date.now();
      span.duration = span.endTime - span.startTime;
      if (metadata) {
        span.metadata = { ...span.metadata, ...metadata };
      }
    }
  }

  endTrace(traceId: string): TraceContext | null {
    const trace = this.traces.get(traceId);
    if (!trace) return null;

    trace.endTime = Date.now();
    trace.duration = trace.endTime - trace.startTime;

    // Log complete trace
    this.logger.info('Distributed trace completed', {
      traceId,
      operation: trace.operation,
      duration: trace.duration,
      spanCount: trace.spans.length,
      spans: trace.spans.map(span => ({
        name: span.name,
        duration: span.duration
      }))
    });

    this.traces.delete(traceId);
    return trace;
  }
}
```

### HTTP Client Tracing

```typescript
@Injectable()
export class TracedHttpService {
  constructor(
    private readonly httpService: HttpService,
    private readonly tracingService: TracingService,
    private readonly logger: LoggerService
  ) {}

  async get<T>(url: string, config?: any): Promise<T> {
    const correlationId = this.logger.getCorrelationId();
    const spanId = this.tracingService.addSpan(correlationId, 'http.request', {
      method: 'GET',
      url
    });

    try {
      const response = await this.httpService.get(url, {
        ...config,
        headers: {
          ...config?.headers,
          'x-correlation-id': correlationId
        }
      }).toPromise();

      this.tracingService.endSpan(correlationId, spanId, {
        status: response.status,
        responseSize: JSON.stringify(response.data).length
      });

      return response.data;
    } catch (error) {
      this.tracingService.endSpan(correlationId, spanId, {
        error: error.message,
        status: error.response?.status
      });

      this.logger.error('HTTP request failed', error, {
        url,
        method: 'GET',
        correlationId
      });

      throw error;
    }
  }
}
```

## Performance Monitoring

### Resource Usage Monitoring

```typescript
@Injectable()
export class ResourceMonitoringService {
  private readonly monitoringInterval = 30000; // 30 seconds
  private intervalId?: NodeJS.Timeout;

  constructor(
    private readonly metricsService: MetricsService,
    private readonly logger: LoggerService
  ) {}

  startMonitoring(): void {
    this.intervalId = setInterval(() => {
      this.collectResourceMetrics();
    }, this.monitoringInterval);

    this.logger.info('Resource monitoring started', {
      interval: this.monitoringInterval
    });
  }

  stopMonitoring(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = undefined;
      
      this.logger.info('Resource monitoring stopped');
    }
  }

  private collectResourceMetrics(): void {
    // Memory usage
    const memoryUsage = process.memoryUsage();
    this.metricsService.recordBusinessMetric('system.memory.heap_used', memoryUsage.heapUsed);
    this.metricsService.recordBusinessMetric('system.memory.heap_total', memoryUsage.heapTotal);
    this.metricsService.recordBusinessMetric('system.memory.external', memoryUsage.external);
    this.metricsService.recordBusinessMetric('system.memory.rss', memoryUsage.rss);

    // CPU usage
    const cpuUsage = process.cpuUsage();
    this.metricsService.recordBusinessMetric('system.cpu.user', cpuUsage.user);
    this.metricsService.recordBusinessMetric('system.cpu.system', cpuUsage.system);

    // Event loop lag
    const start = process.hrtime.bigint();
    setImmediate(() => {
      const lag = Number(process.hrtime.bigint() - start) / 1000000; // Convert to milliseconds
      this.metricsService.recordBusinessMetric('system.event_loop.lag', lag);
    });

    // Garbage collection metrics (if available)
    if (global.gc) {
      const gcStats = this.getGCStats();
      Object.entries(gcStats).forEach(([key, value]) => {
        this.metricsService.recordBusinessMetric(`system.gc.${key}`, value);
      });
    }

    // Check for memory leaks
    if (memoryUsage.heapUsed > 500 * 1024 * 1024) { // 500MB threshold
      this.logger.warn('High memory usage detected', {
        heapUsed: memoryUsage.heapUsed,
        heapTotal: memoryUsage.heapTotal,
        rss: memoryUsage.rss
      });
    }
  }

  private getGCStats(): Record<string, number> {
    // This would require additional setup to get actual GC stats
    // For now, return placeholder
    return {
      collections: 0,
      duration: 0
    };
  }
}
```

### Application Performance Monitoring

```typescript
@Injectable()
export class ApplicationPerformanceService {
  private readonly performanceEntries = new Map<string, PerformanceEntry[]>();

  constructor(
    private readonly metricsService: MetricsService,
    private readonly logger: LoggerService
  ) {}

  markStart(name: string): void {
    performance.mark(`${name}-start`);
  }

  markEnd(name: string): number {
    performance.mark(`${name}-end`);
    performance.measure(name, `${name}-start`, `${name}-end`);
    
    const entries = performance.getEntriesByName(name, 'measure');
    const latestEntry = entries[entries.length - 1];
    
    if (latestEntry) {
      this.metricsService.recordBusinessMetric(`performance.${name}`, latestEntry.duration);
      
      // Clean up old entries
      performance.clearMarks(`${name}-start`);
      performance.clearMarks(`${name}-end`);
      performance.clearMeasures(name);
      
      return latestEntry.duration;
    }
    
    return 0;
  }

  // Monitor critical user journeys
  monitorUserJourney(journeyName: string, userId: string): UserJourneyMonitor {
    return new UserJourneyMonitor(journeyName, userId, this.metricsService, this.logger);
  }
}

class UserJourneyMonitor {
  private steps: JourneyStep[] = [];
  private startTime = Date.now();

  constructor(
    private readonly journeyName: string,
    private readonly userId: string,
    private readonly metricsService: MetricsService,
    private readonly logger: LoggerService
  ) {}

  addStep(stepName: string, metadata?: any): void {
    const step: JourneyStep = {
      name: stepName,
      timestamp: Date.now(),
      duration: Date.now() - (this.steps[this.steps.length - 1]?.timestamp || this.startTime),
      metadata: metadata || {}
    };

    this.steps.push(step);
    
    this.metricsService.recordBusinessMetric(`journey.${this.journeyName}.step.${stepName}`, step.duration);
  }

  complete(success: boolean = true): void {
    const totalDuration = Date.now() - this.startTime;
    
    this.metricsService.recordBusinessMetric(`journey.${this.journeyName}.total`, totalDuration, {
      success: success.toString()
    });

    this.logger.info('User journey completed', {
      journey: this.journeyName,
      userId: this.userId,
      success,
      totalDuration,
      stepCount: this.steps.length,
      steps: this.steps.map(step => ({
        name: step.name,
        duration: step.duration
      }))
    });
  }
}
```

## Alerting and Notifications

### Alert Configuration

```typescript
@Injectable()
export class AlertingService {
  private readonly alertRules: AlertRule[] = [
    {
      name: 'high_error_rate',
      condition: 'error_rate > 0.05', // 5% error rate
      severity: 'warning',
      description: 'High error rate detected'
    },
    {
      name: 'service_down',
      condition: 'health_check_failures > 3',
      severity: 'critical',
      description: 'Service appears to be down'
    },
    {
      name: 'high_memory_usage',
      condition: 'memory_usage > 0.8', // 80% memory usage
      severity: 'warning',
      description: 'High memory usage detected'
    },
    {
      name: 'slow_response_time',
      condition: 'avg_response_time > 5000', // 5 seconds
      severity: 'warning',
      description: 'Slow response times detected'
    }
  ];

  constructor(
    private readonly metricsService: MetricsService,
    private readonly logger: LoggerService,
    private readonly notificationService: NotificationService
  ) {}

  async evaluateAlerts(): Promise<void> {
    const metrics = this.metricsService.getMetrics();
    
    for (const rule of this.alertRules) {
      const shouldAlert = await this.evaluateRule(rule, metrics);
      
      if (shouldAlert) {
        await this.triggerAlert(rule, metrics);
      }
    }
  }

  private async evaluateRule(rule: AlertRule, metrics: any): Promise<boolean> {
    // Simplified rule evaluation - in production, use a proper expression engine
    switch (rule.name) {
      case 'high_error_rate':
        const errorRate = this.calculateErrorRate(metrics);
        return errorRate > 0.05;
        
      case 'service_down':
        const healthFailures = metrics.counters['health.check.failure'] || 0;
        return healthFailures > 3;
        
      case 'high_memory_usage':
        const memoryUsage = this.getLatestMetric(metrics, 'system.memory.heap_used');
        const totalMemory = this.getLatestMetric(metrics, 'system.memory.heap_total');
        return totalMemory > 0 && (memoryUsage / totalMemory) > 0.8;
        
      case 'slow_response_time':
        const avgResponseTime = this.calculateAverageResponseTime(metrics);
        return avgResponseTime > 5000;
        
      default:
        return false;
    }
  }

  private async triggerAlert(rule: AlertRule, metrics: any): Promise<void> {
    const alert: Alert = {
      rule: rule.name,
      severity: rule.severity,
      description: rule.description,
      timestamp: new Date().toISOString(),
      metrics: this.getRelevantMetrics(rule, metrics),
      service: process.env.SERVICE_NAME || 'unknown'
    };

    this.logger.error('Alert triggered', null, alert);
    
    // Send notification
    await this.notificationService.sendAlert(alert);
  }

  private calculateErrorRate(metrics: any): number {
    const totalRequests = metrics.counters['http.requests.total'] || 0;
    const errorRequests = metrics.counters['http.requests.error'] || 0;
    
    return totalRequests > 0 ? errorRequests / totalRequests : 0;
  }

  private getLatestMetric(metrics: any, name: string): number {
    const metricData = metrics.metrics[name];
    if (!metricData || metricData.length === 0) return 0;
    
    return metricData[metricData.length - 1].value;
  }

  private calculateAverageResponseTime(metrics: any): number {
    const responseTimes = metrics.metrics['http.response.duration'] || [];
    if (responseTimes.length === 0) return 0;
    
    const sum = responseTimes.reduce((acc: number, entry: any) => acc + entry.value, 0);
    return sum / responseTimes.length;
  }

  private getRelevantMetrics(rule: AlertRule, metrics: any): any {
    // Return relevant metrics for the alert
    return {
      counters: Object.keys(metrics.counters)
        .filter(key => key.includes(rule.name.split('_')[0]))
        .reduce((acc, key) => {
          acc[key] = metrics.counters[key];
          return acc;
        }, {}),
      timestamp: new Date().toISOString()
    };
  }
}
```

## Dashboard and Visualization

### Metrics Endpoint

```typescript
@Controller('metrics')
export class MetricsController {
  constructor(
    private readonly metricsService: MetricsService,
    private readonly resourceMonitoringService: ResourceMonitoringService
  ) {}

  @Get()
  getMetrics(): any {
    return {
      service: process.env.SERVICE_NAME,
      timestamp: new Date().toISOString(),
      metrics: this.metricsService.getMetrics(),
      system: this.getSystemMetrics()
    };
  }

  @Get('health-summary')
  getHealthSummary(): any {
    const metrics = this.metricsService.getMetrics();
    
    return {
      status: this.calculateOverallHealth(metrics),
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      summary: {
        totalRequests: metrics.counters['http.requests.total'] || 0,
        errorRequests: metrics.counters['http.requests.error'] || 0,
        avgResponseTime: this.calculateAverageResponseTime(metrics),
        memoryUsage: process.memoryUsage()
      }
    };
  }

  private getSystemMetrics(): any {
    return {
      memory: process.memoryUsage(),
      cpu: process.cpuUsage(),
      uptime: process.uptime(),
      version: process.version,
      platform: process.platform
    };
  }

  private calculateOverallHealth(metrics: any): string {
    const errorRate = this.calculateErrorRate(metrics);
    const memoryUsage = this.getMemoryUsagePercentage();
    
    if (errorRate > 0.1 || memoryUsage > 0.9) return 'critical';
    if (errorRate > 0.05 || memoryUsage > 0.8) return 'warning';
    return 'healthy';
  }

  private calculateErrorRate(metrics: any): number {
    const totalRequests = metrics.counters['http.requests.total'] || 0;
    const errorRequests = metrics.counters['http.requests.error'] || 0;
    
    return totalRequests > 0 ? errorRequests / totalRequests : 0;
  }

  private getMemoryUsagePercentage(): number {
    const usage = process.memoryUsage();
    return usage.heapUsed / usage.heapTotal;
  }
}
```

## Best Practices

### Monitoring Guidelines

1. **Log Everything Important**
   - All business operations
   - External service calls
   - Error conditions
   - Performance metrics

2. **Use Correlation IDs**
   - Track requests across services
   - Enable end-to-end tracing
   - Simplify debugging

3. **Implement Circuit Breakers**
   - Prevent cascade failures
   - Monitor external dependencies
   - Graceful degradation

4. **Monitor Business Metrics**
   - Track user journeys
   - Monitor conversion rates
   - Measure feature usage

5. **Automate Alerting**
   - Set up meaningful alerts
   - Avoid alert fatigue
   - Include actionable information

### Performance Optimization

1. **Database Monitoring**
   - Track query performance
   - Monitor connection pools
   - Index optimization

2. **Memory Management**
   - Monitor heap usage
   - Detect memory leaks
   - Optimize garbage collection

3. **Caching Strategy**
   - Monitor cache hit rates
   - Track cache performance
   - Optimize cache policies

### Security Monitoring

1. **Authentication Events**
   - Failed login attempts
   - Token validation failures
   - Suspicious user behavior

2. **Authorization Checks**
   - Access violations
   - Permission escalations
   - Resource access patterns

3. **Data Protection**
   - Sensitive data access
   - Data export activities
   - Encryption usage