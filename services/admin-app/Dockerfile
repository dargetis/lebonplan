# syntax=docker/dockerfile:1.7-labs
# --- PHASE 1: BASE -----------------------------------------------------------
FROM node:24-alpine AS base
RUN apk add --no-cache libc6-compat \
  && corepack enable \
  && corepack prepare pnpm@10.15.0 --activate

# --- PHASE 2: PRUNE MONOREPO -------------------------------------------------
FROM base AS builder
WORKDIR /app

RUN npm install -g turbo@2

COPY . .
RUN turbo prune admin-app --docker

# --- PHASE 3: INSTALL + BUILD ------------------------------------------------
FROM base AS installer
WORKDIR /app

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs \
  && chown nextjs:nodejs /app

ENV HOME=/app
USER nextjs

COPY --from=builder --chown=nextjs:nodejs /app/out/json/ ./
COPY --from=builder --chown=nextjs:nodejs /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN --mount=type=cache,target=/app/.pnpm-store,id=pnpm-store,uid=1001,gid=1001 \
  pnpm install --store-dir /app/.pnpm-store --frozen-lockfile

COPY --from=builder --chown=nextjs:nodejs /app/out/full/ ./

# Next standalone output for a lean runtime image
ENV NEXT_STANDALONE=1
RUN mkdir -p /app/services/admin-app/.next
RUN --mount=type=cache,target=/app/.turbo,id=turbo-monorepo,uid=1001,gid=1001 \
  --mount=type=cache,target=/app/services/admin-app/.next/cache,id=next-admin-app,uid=1001,gid=1001 \
  set -eu; \
  keys="$(grep -E '^NEXT_PUBLIC_[A-Z0-9_]+=' /app/services/admin-app/.env.example | cut -d= -f1 || true)"; \
  for key in $keys; do export "$key=${key}_VALUE"; done; \
  pnpm turbo run build --filter=admin-app --cache-dir=/app/.turbo

# Keep only runtime assets needed by Next standalone
RUN mkdir -p /app/standalone/services/admin-app/.next \
  && cp -R /app/services/admin-app/.next/standalone/. /app/standalone \
  && cp -R /app/services/admin-app/public /app/standalone/services/admin-app/public \
  && cp -R /app/services/admin-app/.next/static /app/standalone/services/admin-app/.next/static

# --- PHASE 4: RUNTIME --------------------------------------------------------
FROM node:24-alpine AS runner
RUN apk add --no-cache libc6-compat

WORKDIR /app

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

COPY --from=installer --chown=nextjs:nodejs /app/standalone ./
COPY --from=installer --chown=nextjs:nodejs /app/services/admin-app/docker/entrypoint.sh /app/services/admin-app/entrypoint.sh

RUN sed -i 's/\r$//' /app/services/admin-app/entrypoint.sh && chmod +x /app/services/admin-app/entrypoint.sh

USER nextjs

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV NEXT_TELEMETRY_DISABLED=1

EXPOSE 3000

WORKDIR /app/services/admin-app
ENTRYPOINT ["/app/services/admin-app/entrypoint.sh"]
CMD ["node", "server.js"]
