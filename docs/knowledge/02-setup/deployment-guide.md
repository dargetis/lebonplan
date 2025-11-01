# Deployment Guide - LeBonPlan

## Overview

This guide provides comprehensive instructions for deploying the LeBonPlan e-commerce platform in production environments. The platform uses a microservices architecture that can be deployed using various strategies including Docker containers, Kubernetes, and cloud platforms.

## Deployment Architecture

### Production Environment Structure

```
Production Environment
├── Load Balancer (nginx/HAProxy)
├── API Gateway (Consul + NestJS)
├── Microservices Cluster
│   ├── users-service (PostgreSQL)
│   ├── announcements-service (MongoDB + Elasticsearch)
│   ├── escrow-sales-service (PostgreSQL)
│   ├── notifications-service (PostgreSQL)
│   ├── payments-service (External APIs)
│   └── logistics-service (External APIs)
├── Database Cluster
│   ├── PostgreSQL (Primary + Read Replicas)
│   ├── MongoDB (Replica Set)
│   ├── Redis (Cluster)
│   └── Elasticsearch (Cluster)
├── Message Broker
│   └── Kafka (Cluster with Zookeeper)
├── Storage
│   └── MinIO (Distributed)
└── Monitoring & Logging
    ├── Prometheus + Grafana
    ├── ELK Stack
    └── Distributed Tracing
```

## Pre-Deployment Checklist

### Infrastructure Requirements

#### Minimum Server Specifications
```yaml
# Production Environment (3-node cluster minimum)
CPU: 4 cores per node (12 cores total)
RAM: 16GB per node (48GB total)
Storage: 500GB SSD per node
Network: 1Gbps bandwidth
OS: Ubuntu 20.04 LTS or RHEL 8+

# Database Nodes (separate from application)
CPU: 8 cores per database node
RAM: 32GB per database node
Storage: 1TB NVMe SSD (with backup storage)
Network: 10Gbps (internal cluster communication)
```

#### Network Configuration
```bash
# Required Ports
# Application Services
3000    # API Gateway
3001    # Announcements Service
3002    # Users Service
3003    # Escrow Sales Service
3004    # Notifications Service
3005    # Payments Service
3006    # Logistics Service

# Database Services
5432    # PostgreSQL
27017   # MongoDB
6379    # Redis
9200    # Elasticsearch

# Infrastructure Services
9092    # Kafka
2181    # Zookeeper
9000    # MinIO
8500    # Consul

# Monitoring
3000    # Grafana
9090    # Prometheus
5601    # Kibana
```

### Security Configuration

#### SSL/TLS Certificates
```bash
# Generate SSL certificates for production
# Using Let's Encrypt (recommended for public domains)
certbot certonly --dns-cloudflare --dns-cloudflare-credentials ~/.secrets/cloudflare.ini -d lebonplan.com -d *.lebonplan.com

# Or use custom CA certificates
openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout lebonplan.key -out lebonplan.crt
```

#### Environment Variables Security
```bash
# Use secure secret management
# AWS Secrets Manager / Azure Key Vault / HashiCorp Vault
export DATABASE_PASSWORD=$(aws secretsmanager get-secret-value --secret-id prod/database/password --query SecretString --output text)
export KAFKA_SASL_PASSWORD=$(vault kv get -field=password secret/kafka/sasl)
```

## Deployment Strategies

### 1. Docker Container Deployment

#### Production Docker Compose

Create `docker/production/compose.prod.yml`:
```yaml
version: '3.8'

services:
  # API Gateway
  api-gateway:
    image: lebonplan/api-gateway:${VERSION}
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - CONSUL_HOST=consul
      - LOG_LEVEL=info
    networks:
      - lebonplan-network
    deploy:
      replicas: 2
      resources:
        limits:
          memory: 512M
          cpus: '0.5'

  # Users Service
  users-service:
    image: lebonplan/users-service:${VERSION}
    environment:
      - NODE_ENV=production
      - DATABASE_URL=${USERS_DB_URL}
      - KAFKA_BROKERS=${KAFKA_BROKERS}
      - DVERIFY_API_KEY=${DVERIFY_API_KEY}
    networks:
      - lebonplan-network
    deploy:
      replicas: 2
      resources:
        limits:
          memory: 1G
          cpus: '1.0'

  # Announcements Service
  announcements-service:
    image: lebonplan/announcements-service:${VERSION}
    environment:
      - NODE_ENV=production
      - MONGODB_URI=${MONGODB_URI}
      - ELASTICSEARCH_NODE=${ELASTICSEARCH_NODE}
      - MINIO_ENDPOINT=${MINIO_ENDPOINT}
    networks:
      - lebonplan-network
    deploy:
      replicas: 2
      resources:
        limits:
          memory: 1G
          cpus: '1.0'

  # Escrow Sales Service
  escrow-sales-service:
    image: lebonplan/escrow-sales-service:${VERSION}
    environment:
      - NODE_ENV=production
      - DATABASE_URL=${ESCROW_DB_URL}
      - KAFKA_BROKERS=${KAFKA_BROKERS}
    networks:
      - lebonplan-network
    deploy:
      replicas: 2
      resources:
        limits:
          memory: 1G
          cpus: '1.0'

  # Load Balancer
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    networks:
      - lebonplan-network
    depends_on:
      - api-gateway

networks:
  lebonplan-network:
    driver: overlay
    attachable: true

volumes:
  postgres-data:
  mongodb-data:
  elasticsearch-data:
  kafka-data:
```

#### Build and Deploy Script
```bash
#!/bin/bash
# deploy.sh

set -e

VERSION=${1:-latest}
ENVIRONMENT=${2:-production}

echo "Building LeBonPlan services version: $VERSION"

# Build all services
pnpm build

# Build Docker images
docker build -t lebonplan/api-gateway:$VERSION services/api-gateway/
docker build -t lebonplan/users-service:$VERSION services/users-service/
docker build -t lebonplan/announcements-service:$VERSION services/announcements-service/
docker build -t lebonplan/escrow-sales-service:$VERSION services/escrow-sales-service/
docker build -t lebonplan/notifications-service:$VERSION services/notifications-service/
docker build -t lebonplan/payments-service:$VERSION services/payments-service/
docker build -t lebonplan/logistics-service:$VERSION services/logistics-service/

# Push to registry
docker push lebonplan/api-gateway:$VERSION
docker push lebonplan/users-service:$VERSION
docker push lebonplan/announcements-service:$VERSION
docker push lebonplan/escrow-sales-service:$VERSION
docker push lebonplan/notifications-service:$VERSION
docker push lebonplan/payments-service:$VERSION
docker push lebonplan/logistics-service:$VERSION

# Deploy to environment
export VERSION=$VERSION
docker stack deploy -c docker/production/compose.prod.yml lebonplan-$ENVIRONMENT

echo "Deployment completed for version: $VERSION"
```

### 2. Kubernetes Deployment

#### Kubernetes Manifests

Create `k8s/production/`:

**Namespace Configuration (`namespace.yaml`)**
```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: lebonplan-prod
  labels:
    name: lebonplan-prod
```

**ConfigMap (`configmap.yaml`)**
```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: lebonplan-config
  namespace: lebonplan-prod
data:
  NODE_ENV: "production"
  LOG_LEVEL: "info"
  KAFKA_BROKERS: "kafka-cluster:9092"
  CONSUL_HOST: "consul-cluster"
  ELASTICSEARCH_NODE: "http://elasticsearch-cluster:9200"
  MINIO_ENDPOINT: "minio-cluster:9000"
```

**Secrets (`secrets.yaml`)**
```yaml
apiVersion: v1
kind: Secret
metadata:
  name: lebonplan-secrets
  namespace: lebonplan-prod
type: Opaque
data:
  database-password: <base64-encoded-password>
  mongodb-uri: <base64-encoded-uri>
  dverify-api-key: <base64-encoded-key>
  kafka-sasl-password: <base64-encoded-password>
```

**Service Deployment (`users-service.yaml`)**
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: users-service
  namespace: lebonplan-prod
spec:
  replicas: 3
  selector:
    matchLabels:
      app: users-service
  template:
    metadata:
      labels:
        app: users-service
    spec:
      containers:
      - name: users-service
        image: lebonplan/users-service:latest
        ports:
        - containerPort: 3002
        env:
        - name: NODE_ENV
          valueFrom:
            configMapKeyRef:
              name: lebonplan-config
              key: NODE_ENV
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: lebonplan-secrets
              key: database-url
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "1Gi"
            cpu: "1"
        livenessProbe:
          httpGet:
            path: /health
            port: 3002
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 3002
          initialDelaySeconds: 5
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: users-service
  namespace: lebonplan-prod
spec:
  selector:
    app: users-service
  ports:
  - protocol: TCP
    port: 80
    targetPort: 3002
  type: ClusterIP
```

**Ingress Controller (`ingress.yaml`)**
```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: lebonplan-ingress
  namespace: lebonplan-prod
  annotations:
    kubernetes.io/ingress.class: nginx
    cert-manager.io/cluster-issuer: letsencrypt-prod
    nginx.ingress.kubernetes.io/rewrite-target: /
spec:
  tls:
  - hosts:
    - api.lebonplan.com
    secretName: lebonplan-tls
  rules:
  - host: api.lebonplan.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: api-gateway
            port:
              number: 80
      - path: /users
        pathType: Prefix
        backend:
          service:
            name: users-service
            port:
              number: 80
      - path: /announcements
        pathType: Prefix
        backend:
          service:
            name: announcements-service
            port:
              number: 80
```

#### Kubernetes Deployment Script
```bash
#!/bin/bash
# k8s-deploy.sh

set -e

NAMESPACE=lebonplan-prod
VERSION=${1:-latest}

echo "Deploying LeBonPlan to Kubernetes namespace: $NAMESPACE"

# Create namespace
kubectl apply -f k8s/production/namespace.yaml

# Apply configurations
kubectl apply -f k8s/production/configmap.yaml
kubectl apply -f k8s/production/secrets.yaml

# Deploy services
kubectl apply -f k8s/production/
kubectl set image deployment/users-service users-service=lebonplan/users-service:$VERSION -n $NAMESPACE
kubectl set image deployment/announcements-service announcements-service=lebonplan/announcements-service:$VERSION -n $NAMESPACE
kubectl set image deployment/escrow-sales-service escrow-sales-service=lebonplan/escrow-sales-service:$VERSION -n $NAMESPACE

# Wait for rollout
kubectl rollout status deployment/users-service -n $NAMESPACE
kubectl rollout status deployment/announcements-service -n $NAMESPACE
kubectl rollout status deployment/escrow-sales-service -n $NAMESPACE

echo "Deployment completed. Services are rolling out..."
```

### 3. Cloud Platform Deployment

#### AWS ECS Deployment

**Task Definition (`task-definition.json`)**
```json
{
  "family": "lebonplan-users-service",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "1024",
  "memory": "2048",
  "executionRoleArn": "arn:aws:iam::account:role/ecsTaskExecutionRole",
  "taskRoleArn": "arn:aws:iam::account:role/ecsTaskRole",
  "containerDefinitions": [
    {
      "name": "users-service",
      "image": "lebonplan/users-service:latest",
      "portMappings": [
        {
          "containerPort": 3002,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {
          "name": "NODE_ENV",
          "value": "production"
        }
      ],
      "secrets": [
        {
          "name": "DATABASE_URL",
          "valueFrom": "arn:aws:secretsmanager:region:account:secret:lebonplan/database-url"
        }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/lebonplan-users-service",
          "awslogs-region": "us-west-2",
          "awslogs-stream-prefix": "ecs"
        }
      },
      "healthCheck": {
        "command": ["CMD-SHELL", "curl -f http://localhost:3002/health || exit 1"],
        "interval": 30,
        "timeout": 5,
        "retries": 3
      }
    }
  ]
}
```

#### Azure Container Instances

**ARM Template (`azuredeploy.json`)**
```json
{
  "$schema": "https://schema.management.azure.com/schemas/2019-04-01/deploymentTemplate.json#",
  "contentVersion": "1.0.0.0",
  "parameters": {
    "containerGroupName": {
      "type": "string",
      "defaultValue": "lebonplan-services"
    }
  },
  "resources": [
    {
      "type": "Microsoft.ContainerInstance/containerGroups",
      "apiVersion": "2019-12-01",
      "name": "[parameters('containerGroupName')]",
      "location": "[resourceGroup().location]",
      "properties": {
        "containers": [
          {
            "name": "users-service",
            "properties": {
              "image": "lebonplan/users-service:latest",
              "ports": [
                {
                  "port": 3002,
                  "protocol": "TCP"
                }
              ],
              "environmentVariables": [
                {
                  "name": "NODE_ENV",
                  "value": "production"
                }
              ],
              "resources": {
                "requests": {
                  "cpu": 1,
                  "memoryInGB": 2
                }
              }
            }
          }
        ],
        "osType": "Linux",
        "ipAddress": {
          "type": "Public",
          "ports": [
            {
              "port": 80,
              "protocol": "TCP"
            }
          ]
        }
      }
    }
  ]
}
```

## Database Deployment

### PostgreSQL Production Setup

#### High Availability Configuration
```yaml
# docker-compose.postgres.yml
version: '3.8'

services:
  postgres-primary:
    image: postgres:14-alpine
    environment:
      POSTGRES_DB: lebonplan
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_REPLICATION_USER: replica
      POSTGRES_REPLICATION_PASSWORD: ${REPLICA_PASSWORD}
    volumes:
      - postgres-primary-data:/var/lib/postgresql/data
      - ./postgresql.conf:/etc/postgresql/postgresql.conf
      - ./pg_hba.conf:/etc/postgresql/pg_hba.conf
    command: postgres -c config_file=/etc/postgresql/postgresql.conf
    ports:
      - "5432:5432"
    networks:
      - postgres-network

  postgres-replica:
    image: postgres:14-alpine
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      PGUSER: postgres
      POSTGRES_PRIMARY_HOST: postgres-primary
      POSTGRES_PRIMARY_PORT: 5432
      POSTGRES_REPLICATION_USER: replica
      POSTGRES_REPLICATION_PASSWORD: ${REPLICA_PASSWORD}
    volumes:
      - postgres-replica-data:/var/lib/postgresql/data
    depends_on:
      - postgres-primary
    networks:
      - postgres-network

volumes:
  postgres-primary-data:
  postgres-replica-data:

networks:
  postgres-network:
    driver: bridge
```

#### PostgreSQL Configuration (`postgresql.conf`)
```ini
# Connection settings
listen_addresses = '*'
port = 5432
max_connections = 200

# Memory settings
shared_buffers = 256MB
effective_cache_size = 1GB
work_mem = 4MB
maintenance_work_mem = 64MB

# WAL settings for replication
wal_level = replica
max_wal_senders = 3
max_replication_slots = 3
hot_standby = on

# Performance settings
random_page_cost = 1.1
effective_io_concurrency = 200
checkpoint_completion_target = 0.9
wal_buffers = 16MB

# Logging
log_destination = 'stderr'
logging_collector = on
log_directory = 'pg_log'
log_filename = 'postgresql-%Y-%m-%d_%H%M%S.log'
log_min_duration_statement = 1000
```

### MongoDB Production Setup

#### Replica Set Configuration
```yaml
# docker-compose.mongodb.yml
version: '3.8'

services:
  mongodb-primary:
    image: mongo:6.0
    command: mongod --replSet rs0 --bind_ip_all
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: ${MONGO_PASSWORD}
    volumes:
      - mongodb-primary-data:/data/db
      - ./mongo-init.js:/docker-entrypoint-initdb.d/mongo-init.js
    ports:
      - "27017:27017"
    networks:
      - mongodb-network

  mongodb-secondary-1:
    image: mongo:6.0
    command: mongod --replSet rs0 --bind_ip_all
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: ${MONGO_PASSWORD}
    volumes:
      - mongodb-secondary-1-data:/data/db
    depends_on:
      - mongodb-primary
    networks:
      - mongodb-network

  mongodb-secondary-2:
    image: mongo:6.0
    command: mongod --replSet rs0 --bind_ip_all
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: ${MONGO_PASSWORD}
    volumes:
      - mongodb-secondary-2-data:/data/db
    depends_on:
      - mongodb-primary
    networks:
      - mongodb-network

volumes:
  mongodb-primary-data:
  mongodb-secondary-1-data:
  mongodb-secondary-2-data:

networks:
  mongodb-network:
    driver: bridge
```

#### MongoDB Initialization Script (`mongo-init.js`)
```javascript
// Initialize replica set
rs.initiate({
  _id: "rs0",
  members: [
    { _id: 0, host: "mongodb-primary:27017", priority: 1 },
    { _id: 1, host: "mongodb-secondary-1:27017", priority: 0.5 },
    { _id: 2, host: "mongodb-secondary-2:27017", priority: 0.5 }
  ]
});

// Create application user
db = db.getSiblingDB('admin');
db.createUser({
  user: 'lebonplan',
  pwd: 'secure-password',
  roles: [
    { role: 'readWrite', db: 'announcements' },
    { role: 'readWrite', db: 'search' }
  ]
});
```

## Infrastructure Services

### Load Balancer Configuration

#### nginx Configuration (`nginx.conf`)
```nginx
upstream api_gateway {
    least_conn;
    server api-gateway-1:3000 max_fails=3 fail_timeout=30s;
    server api-gateway-2:3000 max_fails=3 fail_timeout=30s;
}

upstream users_service {
    least_conn;
    server users-service-1:3002 max_fails=3 fail_timeout=30s;
    server users-service-2:3002 max_fails=3 fail_timeout=30s;
}

server {
    listen 80;
    server_name api.lebonplan.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.lebonplan.com;

    ssl_certificate /etc/nginx/ssl/lebonplan.crt;
    ssl_certificate_key /etc/nginx/ssl/lebonplan.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # API Gateway (default route)
    location / {
        proxy_pass http://api_gateway;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Health check
        proxy_connect_timeout 5s;
        proxy_send_timeout 10s;
        proxy_read_timeout 10s;
    }

    # Direct service routes (bypass gateway for specific needs)
    location /direct/users/ {
        proxy_pass http://users_service/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Health check endpoint
    location /health {
        access_log off;
        return 200 "healthy\n";
        add_header Content-Type text/plain;
    }
}
```

### Service Discovery with Consul

#### Consul Configuration (`consul.hcl`)
```hcl
datacenter = "lebonplan-prod"
data_dir = "/opt/consul/data"
log_level = "INFO"
server = true
bootstrap_expect = 3

bind_addr = "{{ GetInterfaceIP \"eth0\" }}"
client_addr = "0.0.0.0"

retry_join = [
  "consul-1.internal",
  "consul-2.internal",
  "consul-3.internal"
]

ui_config {
  enabled = true
}

connect {
  enabled = true
}

acl = {
  enabled = true
  default_policy = "deny"
  enable_token_persistence = true
}
```

### Message Broker (Kafka)

#### Kafka Production Configuration
```yaml
# docker-compose.kafka.yml
version: '3.8'

services:
  zookeeper-1:
    image: confluentinc/cp-zookeeper:7.4.0
    environment:
      ZOOKEEPER_CLIENT_PORT: 2181
      ZOOKEEPER_TICK_TIME: 2000
      ZOOKEEPER_SERVER_ID: 1
      ZOOKEEPER_SERVERS: zookeeper-1:2888:3888;zookeeper-2:2888:3888;zookeeper-3:2888:3888
    volumes:
      - zookeeper-1-data:/var/lib/zookeeper/data
      - zookeeper-1-logs:/var/lib/zookeeper/log
    networks:
      - kafka-network

  kafka-1:
    image: confluentinc/cp-kafka:7.4.0
    depends_on:
      - zookeeper-1
      - zookeeper-2
      - zookeeper-3
    environment:
      KAFKA_BROKER_ID: 1
      KAFKA_ZOOKEEPER_CONNECT: zookeeper-1:2181,zookeeper-2:2181,zookeeper-3:2181
      KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: PLAINTEXT:PLAINTEXT,PLAINTEXT_HOST:PLAINTEXT
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://kafka-1:9092,PLAINTEXT_HOST://localhost:19092
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 3
      KAFKA_TRANSACTION_STATE_LOG_MIN_ISR: 2
      KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR: 3
      KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS: 0
      KAFKA_JMX_PORT: 9101
      KAFKA_JMX_HOSTNAME: localhost
    volumes:
      - kafka-1-data:/var/lib/kafka/data
    networks:
      - kafka-network

volumes:
  zookeeper-1-data:
  zookeeper-1-logs:
  kafka-1-data:

networks:
  kafka-network:
    driver: bridge
```

## Environment Configuration

### Production Environment Variables

#### Environment Files per Service

**API Gateway (.env.production)**
```bash
NODE_ENV=production
PORT=3000
SERVICE_NAME=api-gateway
SERVICE_VERSION=1.0.0

# Service Discovery
CONSUL_HOST=consul-cluster.internal
CONSUL_PORT=8500

# Logging
LOG_LEVEL=info
LOG_FILE_PATH=/var/log/api-gateway/service.log

# Security
CORS_ORIGIN=https://lebonplan.com,https://www.lebonplan.com
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=1000

# Services
USERS_SERVICE_URL=http://users-service:3002
ANNOUNCEMENTS_SERVICE_URL=http://announcements-service:3001
ESCROW_SALES_SERVICE_URL=http://escrow-sales-service:3003
```

**Users Service (.env.production)**
```bash
NODE_ENV=production
PORT=3002
SERVICE_NAME=users-service
SERVICE_VERSION=1.0.0

# Database
DATABASE_URL=postgresql://lebonplan_user:${DB_PASSWORD}@postgres-primary.internal:5432/lebonplan_users?sslmode=require
DATABASE_READ_URL=postgresql://lebonplan_user:${DB_PASSWORD}@postgres-replica.internal:5432/lebonplan_users?sslmode=require

# Authentication
DVERIFY_API_KEY=${DVERIFY_API_KEY}
DVERIFY_API_URL=https://api.dverify.com
JWT_SECRET=${JWT_SECRET}
JWT_EXPIRES_IN=7d

# Kafka
KAFKA_CLIENT_ID=users-service
KAFKA_BROKERS=kafka-1.internal:9092,kafka-2.internal:9092,kafka-3.internal:9092
KAFKA_GROUP_ID=users-group
KAFKA_SASL_MECHANISM=PLAIN
KAFKA_SASL_USERNAME=lebonplan
KAFKA_SASL_PASSWORD=${KAFKA_PASSWORD}

# Logging
LOG_LEVEL=info
LOG_FILE_PATH=/var/log/users-service/service.log
```

### Secrets Management

#### AWS Secrets Manager Integration
```typescript
// src/config/secrets.service.ts
import { Injectable } from '@nestjs/common';
import { SecretsManager } from 'aws-sdk';

@Injectable()
export class SecretsService {
  private secretsManager: SecretsManager;

  constructor() {
    this.secretsManager = new SecretsManager({
      region: process.env.AWS_REGION || 'us-west-2',
    });
  }

  async getSecret(secretName: string): Promise<string> {
    try {
      const result = await this.secretsManager
        .getSecretValue({ SecretId: secretName })
        .promise();
      
      return result.SecretString;
    } catch (error) {
      throw new Error(`Failed to retrieve secret ${secretName}: ${error.message}`);
    }
  }

  async getDatabaseUrl(): Promise<string> {
    return this.getSecret('lebonplan/database/url');
  }

  async getKafkaPassword(): Promise<string> {
    return this.getSecret('lebonplan/kafka/password');
  }
}
```

## Monitoring and Observability

### Application Monitoring

#### Prometheus Configuration (`prometheus.yml`)
```yaml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

rule_files:
  - "rules/*.yml"

alerting:
  alertmanagers:
    - static_configs:
        - targets:
          - alertmanager:9093

scrape_configs:
  - job_name: 'lebonplan-services'
    static_configs:
      - targets:
        - 'api-gateway:3000'
        - 'users-service:3002'
        - 'announcements-service:3001'
        - 'escrow-sales-service:3003'
    metrics_path: '/metrics'
    scrape_interval: 30s

  - job_name: 'postgres'
    static_configs:
      - targets: ['postgres-exporter:9187']

  - job_name: 'mongodb'
    static_configs:
      - targets: ['mongodb-exporter:9216']

  - job_name: 'kafka'
    static_configs:
      - targets: ['kafka-exporter:9308']
```

#### Grafana Dashboard Configuration
```json
{
  "dashboard": {
    "title": "LeBonPlan Services Overview",
    "panels": [
      {
        "title": "Request Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(http_requests_total[5m])",
            "legendFormat": "{{service}} - {{method}} {{path}}"
          }
        ]
      },
      {
        "title": "Response Time",
        "type": "graph",
        "targets": [
          {
            "expr": "histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))",
            "legendFormat": "95th percentile"
          }
        ]
      },
      {
        "title": "Error Rate",
        "type": "singlestat",
        "targets": [
          {
            "expr": "rate(http_requests_total{status=~\"5..\"}[5m])",
            "legendFormat": "5xx errors"
          }
        ]
      }
    ]
  }
}
```

### Logging Strategy

#### ELK Stack Configuration
```yaml
# docker-compose.elk.yml
version: '3.8'

services:
  elasticsearch:
    image: docker.elastic.co/elasticsearch/elasticsearch:8.8.0
    environment:
      - discovery.type=single-node
      - xpack.security.enabled=false
      - "ES_JAVA_OPTS=-Xms1g -Xmx1g"
    volumes:
      - elasticsearch-data:/usr/share/elasticsearch/data
    ports:
      - "9200:9200"
    networks:
      - elk-network

  logstash:
    image: docker.elastic.co/logstash/logstash:8.8.0
    volumes:
      - ./logstash.conf:/usr/share/logstash/pipeline/logstash.conf
    ports:
      - "5044:5044"
    environment:
      LS_JAVA_OPTS: "-Xmx256m -Xms256m"
    networks:
      - elk-network
    depends_on:
      - elasticsearch

  kibana:
    image: docker.elastic.co/kibana/kibana:8.8.0
    environment:
      ELASTICSEARCH_HOSTS: http://elasticsearch:9200
    ports:
      - "5601:5601"
    networks:
      - elk-network
    depends_on:
      - elasticsearch

volumes:
  elasticsearch-data:

networks:
  elk-network:
    driver: bridge
```

## Backup and Disaster Recovery

### Automated Backup Strategy

#### Database Backup Script
```bash
#!/bin/bash
# backup.sh

set -e

BACKUP_DIR="/backups"
DATE=$(date +%Y%m%d_%H%M%S)
S3_BUCKET="lebonplan-backups"

# PostgreSQL Backup
echo "Starting PostgreSQL backup..."
docker exec postgres-primary pg_dumpall -U postgres > "$BACKUP_DIR/postgres_backup_$DATE.sql"
gzip "$BACKUP_DIR/postgres_backup_$DATE.sql"
aws s3 cp "$BACKUP_DIR/postgres_backup_$DATE.sql.gz" "s3://$S3_BUCKET/postgres/"

# MongoDB Backup
echo "Starting MongoDB backup..."
docker exec mongodb-primary mongodump --username admin --password $MONGO_PASSWORD --authenticationDatabase admin --out "$BACKUP_DIR/mongodb_backup_$DATE"
tar -czf "$BACKUP_DIR/mongodb_backup_$DATE.tar.gz" -C "$BACKUP_DIR" "mongodb_backup_$DATE"
aws s3 cp "$BACKUP_DIR/mongodb_backup_$DATE.tar.gz" "s3://$S3_BUCKET/mongodb/"

# Cleanup local backups older than 7 days
find "$BACKUP_DIR" -name "*.sql.gz" -mtime +7 -delete
find "$BACKUP_DIR" -name "*.tar.gz" -mtime +7 -delete

echo "Backup completed successfully"
```

#### Backup Cron Job
```bash
# Add to crontab: crontab -e
# Daily backup at 2 AM
0 2 * * * /usr/local/bin/backup.sh >> /var/log/backup.log 2>&1

# Weekly full backup on Sunday at 1 AM
0 1 * * 0 /usr/local/bin/full-backup.sh >> /var/log/backup.log 2>&1
```

### Disaster Recovery Plan

#### Recovery Procedures
```bash
#!/bin/bash
# disaster-recovery.sh

set -e

RESTORE_DATE=${1:-latest}
S3_BUCKET="lebonplan-backups"
RESTORE_DIR="/restore"

echo "Starting disaster recovery for date: $RESTORE_DATE"

# Stop all services
docker stack rm lebonplan-production

# Download backups
aws s3 cp "s3://$S3_BUCKET/postgres/postgres_backup_$RESTORE_DATE.sql.gz" "$RESTORE_DIR/"
aws s3 cp "s3://$S3_BUCKET/mongodb/mongodb_backup_$RESTORE_DATE.tar.gz" "$RESTORE_DIR/"

# Restore PostgreSQL
gunzip "$RESTORE_DIR/postgres_backup_$RESTORE_DATE.sql.gz"
docker exec postgres-primary psql -U postgres < "$RESTORE_DIR/postgres_backup_$RESTORE_DATE.sql"

# Restore MongoDB
tar -xzf "$RESTORE_DIR/mongodb_backup_$RESTORE_DATE.tar.gz" -C "$RESTORE_DIR"
docker exec mongodb-primary mongorestore --username admin --password $MONGO_PASSWORD --authenticationDatabase admin "$RESTORE_DIR/mongodb_backup_$RESTORE_DATE"

# Restart services
docker stack deploy -c docker/production/compose.prod.yml lebonplan-production

echo "Disaster recovery completed"
```

## Performance Optimization

### Service Performance Tuning

#### Node.js Production Optimization
```dockerfile
# Dockerfile optimization for production
FROM node:18-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

FROM node:18-alpine AS runtime

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nestjs -u 1001

# Set production environment
ENV NODE_ENV=production
ENV NODE_OPTIONS="--max-old-space-size=1024"

WORKDIR /app
COPY --from=builder --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --chown=nestjs:nodejs dist ./dist

USER nestjs

EXPOSE 3000

CMD ["node", "dist/main.js"]
```

### Database Performance Tuning

#### PostgreSQL Connection Pool Configuration
```typescript
// src/config/database.config.ts
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const databaseConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  url: process.env.DATABASE_URL,
  poolSize: 20,
  extra: {
    connectionLimit: 20,
    acquireTimeout: 60000,
    timeout: 60000,
    reconnect: true,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  },
  cache: {
    type: 'redis',
    options: {
      host: process.env.REDIS_HOST,
      port: parseInt(process.env.REDIS_PORT) || 6379,
      password: process.env.REDIS_PASSWORD,
    },
    duration: 30000, // 30 seconds
  },
};
```

## Security Hardening

### Container Security

#### Security Dockerfile Best Practices
```dockerfile
FROM node:18-alpine AS base

# Security updates
RUN apk update && apk upgrade && apk add --no-cache dumb-init

# Create non-root user
RUN adduser -D -s /bin/sh nodejs

# Set working directory
WORKDIR /app

# Copy package files with proper ownership
COPY --chown=nodejs:nodejs package*.json ./

# Install dependencies
RUN npm ci --only=production && npm cache clean --force

# Copy application code
COPY --chown=nodejs:nodejs dist ./dist

# Drop privileges
USER nodejs

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node healthcheck.js

CMD ["node", "dist/main.js"]
```

### Network Security

#### Firewall Configuration
```bash
# iptables rules for production
#!/bin/bash
# firewall-setup.sh

# Flush existing rules
iptables -F
iptables -X
iptables -t nat -F
iptables -t nat -X

# Default policies
iptables -P INPUT DROP
iptables -P FORWARD DROP
iptables -P OUTPUT ACCEPT

# Allow loopback
iptables -A INPUT -i lo -j ACCEPT

# Allow established connections
iptables -A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPT

# Allow SSH (change port as needed)
iptables -A INPUT -p tcp --dport 22 -j ACCEPT

# Allow HTTP/HTTPS
iptables -A INPUT -p tcp --dport 80 -j ACCEPT
iptables -A INPUT -p tcp --dport 443 -j ACCEPT

# Allow internal service communication
iptables -A INPUT -s 10.0.0.0/16 -j ACCEPT

# Log dropped packets
iptables -A INPUT -m limit --limit 5/min -j LOG --log-prefix "iptables denied: " --log-level 7

# Save rules
iptables-save > /etc/iptables/rules.v4
```

## Troubleshooting

### Common Deployment Issues

#### Service Discovery Problems
```bash
# Check Consul cluster health
curl http://consul-server:8500/v1/status/leader
curl http://consul-server:8500/v1/status/peers

# Check service registration
curl http://consul-server:8500/v1/catalog/services

# Debug service connectivity
docker exec service-container nslookup users-service.service.consul
```

#### Database Connection Issues
```bash
# Test PostgreSQL connection
docker exec postgres-container psql -U postgres -c "SELECT version();"

# Test MongoDB connection
docker exec mongodb-container mongosh --eval "db.runCommand('ping')"

# Check connection pools
curl http://service:port/health/database
```

#### Performance Issues
```bash
# Monitor container resources
docker stats

# Check application metrics
curl http://service:port/metrics

# Database performance
docker exec postgres-container pg_stat_activity
```

### Monitoring and Alerting

#### Critical Alerts Configuration
```yaml
# alerts.yml
groups:
  - name: lebonplan.rules
    rules:
      - alert: ServiceDown
        expr: up == 0
        for: 1m
        labels:
          severity: critical
        annotations:
          summary: "Service {{ $labels.instance }} is down"
          description: "{{ $labels.instance }} has been down for more than 1 minute"

      - alert: HighErrorRate
        expr: rate(http_requests_total{status=~"5.."}[5m]) > 0.1
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "High error rate on {{ $labels.instance }}"
          description: "Error rate is {{ $value }} errors per second"

      - alert: DatabaseConnectionHigh
        expr: postgres_connections_active / postgres_connections_max > 0.8
        for: 2m
        labels:
          severity: warning
        annotations:
          summary: "High database connection usage"
          description: "Database connection usage is above 80%"
```

## Related Documentation

- [Development Setup Guide](./development-setup.md)
- [Database Setup Guide](./database-setup.md)
- [System Architecture](../01-architecture/system-architecture.md)
- [Monitoring Guide](../05-operations/monitoring-guide.md)

---

**Status**: Production-ready deployment procedures
**Last Updated**: 2025-06-20
**Next Review**: Quarterly security and performance review