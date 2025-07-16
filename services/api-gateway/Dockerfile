FROM node:20-alpine AS base
RUN apk add --no-cache libc6-compat
RUN corepack enable && corepack prepare pnpm@10.7.1 --activate

FROM base AS builder
WORKDIR /app
RUN npm install -g turbo@^2
COPY . .

# Generate a partial monorepo with a pruned lockfile for api-gateway
RUN turbo prune api-gateway --docker

FROM base AS installer
WORKDIR /app

# First install the dependencies (as they change less often)
COPY --from=builder /app/out/json/ .
COPY --from=builder /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN pnpm install --frozen-lockfile

# Build the project
COPY --from=builder /app/out/full/ .

# Build the specific service
RUN pnpm turbo run build --filter=api-gateway

FROM base AS runner
WORKDIR /app

# Don't run production as root
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nestjs
USER nestjs

# Copy built application and dependencies
COPY --from=installer --chown=nestjs:nodejs /app/services/api-gateway/dist ./dist
COPY --from=installer --chown=nestjs:nodejs /app/services/api-gateway/package.json ./package.json
COPY --from=installer --chown=nestjs:nodejs /app/services/api-gateway/node_modules ./node_modules

# Environment variables
ENV NODE_ENV=production

# Expose port
EXPOSE 3000

# Start the application
CMD ["node", "dist/main"]
