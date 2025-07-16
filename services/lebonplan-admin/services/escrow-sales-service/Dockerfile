FROM node:20-alpine AS base
RUN apk add --no-cache openssl libc6-compat
RUN corepack enable && corepack prepare pnpm@10.7.1 --activate

FROM base AS builder
WORKDIR /app
RUN npm install -g turbo@^2
COPY . .

# Generate a partial monorepo with a pruned lockfile for escrow-sales-service
RUN turbo prune escrow-sales-service --docker

FROM base AS installer
WORKDIR /app

# First install the dependencies (as they change less often)
COPY --from=builder /app/out/json/ .
COPY --from=builder /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN pnpm install --frozen-lockfile

# Copy source code
COPY --from=builder /app/out/full/ .

# Build shared packages first (required dependencies)
RUN pnpm turbo run build --filter="@lebonplan/shared-*"

# Generate Prisma client for escrow-sales-service
RUN cd services/escrow-sales-service && npx prisma generate

# Build the specific service (after shared packages are built)
RUN pnpm turbo run build --filter=escrow-sales-service

FROM base AS runner
WORKDIR /app

# Don't run production as root
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nestjs
USER nestjs

# Copy built application and dependencies
COPY --from=installer --chown=nestjs:nodejs /app/services/escrow-sales-service/dist ./dist
COPY --from=installer --chown=nestjs:nodejs /app/services/escrow-sales-service/package.json ./package.json
COPY --from=installer --chown=nestjs:nodejs /app/services/escrow-sales-service/node_modules ./node_modules
COPY --from=installer --chown=nestjs:nodejs /app/services/escrow-sales-service/prisma ./prisma
COPY --from=installer --chown=nestjs:nodejs /app/services/escrow-sales-service/generated ./generated

# Environment variables
ARG POSTGRES_DATABASE_URL
ARG PRISMA_DATABASE_PROVIDER
ENV POSTGRES_DATABASE_URL=${POSTGRES_DATABASE_URL}
ENV PRISMA_DATABASE_PROVIDER=${PRISMA_DATABASE_PROVIDER}
ENV NODE_ENV=production

# Expose port
EXPOSE 3004

# Start the application
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main"]
