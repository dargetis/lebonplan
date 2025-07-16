FROM node:20-alpine AS base
RUN apk add --no-cache openssl libc6-compat
RUN corepack enable && corepack prepare pnpm@10.7.1 --activate

FROM base AS builder
WORKDIR /app
RUN npm install -g turbo@^2
COPY . .

# Generate a partial monorepo with a pruned lockfile for announcements-service
RUN turbo prune announcements-service --docker

FROM base AS installer
WORKDIR /app

# First install the dependencies (as they change less often)
COPY --from=builder /app/out/json/ .
COPY --from=builder /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN pnpm install --frozen-lockfile

# Build the project
COPY --from=builder /app/out/full/ .

# Generate Prisma client for announcements-service
RUN cd services/announcements-service && npx prisma generate

# Build the specific service
RUN pnpm turbo run build --filter=announcements-service

FROM base AS runner
WORKDIR /app

# Don't run production as root
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nestjs
USER nestjs

# Copy built application and dependencies
COPY --from=installer --chown=nestjs:nodejs /app/services/announcements-service/dist ./dist
COPY --from=installer --chown=nestjs:nodejs /app/services/announcements-service/package.json ./package.json
COPY --from=installer --chown=nestjs:nodejs /app/services/announcements-service/node_modules ./node_modules
COPY --from=installer --chown=nestjs:nodejs /app/services/announcements-service/prisma ./prisma
COPY --from=installer --chown=nestjs:nodejs /app/services/announcements-service/generated ./generated

# Environment variables
ARG MONGO_DATABASE_URL
ENV MONGO_DATABASE_URL=${MONGO_DATABASE_URL}
ENV NODE_ENV=production

# Expose port
EXPOSE 3000

# Start the application (MongoDB uses db push instead of migrate)
CMD ["sh", "-c", "npx prisma db push && node dist/src/main"]
