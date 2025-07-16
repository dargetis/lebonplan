FROM node:20-alpine AS base
RUN apk add --no-cache openssl libc6-compat
RUN corepack enable && corepack prepare pnpm@10.7.1 --activate

FROM base AS builder
WORKDIR /app
RUN npm install -g turbo@^2
COPY . .

# Generate a partial monorepo with a pruned lockfile for users-service
RUN turbo prune users-service --docker

FROM base AS installer
WORKDIR /app

# First install the dependencies (as they change less often)
COPY --from=builder /app/out/json/ .
COPY --from=builder /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN pnpm install --frozen-lockfile

# Build the project
COPY --from=builder /app/out/full/ .

# Generate Prisma client for users-service
RUN cd services/users-service && npx prisma generate

# Build the specific service
RUN pnpm turbo run build --filter=users-service

FROM base AS runner
WORKDIR /app

# Don't run production as root
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nestjs
USER nestjs

# Copy built application and dependencies
COPY --from=installer --chown=nestjs:nodejs /app/services/users-service/dist ./dist
COPY --from=installer --chown=nestjs:nodejs /app/services/users-service/package.json ./package.json
COPY --from=installer --chown=nestjs:nodejs /app/services/users-service/node_modules ./node_modules
COPY --from=installer --chown=nestjs:nodejs /app/services/users-service/prisma ./prisma
COPY --from=installer --chown=nestjs:nodejs /app/services/users-service/generated ./generated

# Environment variables
ARG POSTGRES_DATABASE_URL
ENV POSTGRES_DATABASE_URL=${POSTGRES_DATABASE_URL}
ENV NODE_ENV=production

# Expose port
EXPOSE 3000

# Start the application
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main"]
