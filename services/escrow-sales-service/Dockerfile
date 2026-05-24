# syntax=docker/dockerfile:1.7-labs
# --- PHASE 1 : BASE (common setup) ---
FROM node:24-alpine AS base
RUN apk add --no-cache openssl libc6-compat \
  && corepack enable \
  && corepack prepare pnpm@10.15.0 --activate

# --- PHASE 2 : BUILDER (prune + out/json + out/full) ---
FROM base AS builder
WORKDIR /app

# 1) Installer Turbo CLI pour prune
RUN npm install -g turbo@2

# 2) Copier tout le monorepo
COPY . .

# 3) Pruner pour n’inclure que escrow-sales-service
RUN turbo prune escrow-sales-service --docker

# --- PHASE 3 : FINAL (installer + build + runner fusionnés) ---
FROM base AS final
WORKDIR /app

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nestjs \
  && chown nestjs:nodejs /app

ENV HOME=/app
USER nestjs

# 4) Installer les dépendances racines (cache-friendly)
COPY --from=builder --chown=nestjs:nodejs /app/out/json/ ./
COPY --from=builder --chown=nestjs:nodejs /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN --mount=type=cache,target=/app/.pnpm-store,id=pnpm-store,uid=1001,gid=1001 \
  pnpm install --store-dir /app/.pnpm-store --frozen-lockfile

# 5) Copier tout le code pruné (shared + service)
COPY --from=builder --chown=nestjs:nodejs /app/out/full/ ./

# 6) Builder le service ciblé
RUN --mount=type=cache,target=/app/.turbo,id=turbo-monorepo,uid=1001,gid=1001 \
  cd services/escrow-sales-service && npx prisma generate \
  && cd ../../ && pnpm turbo run build --filter=escrow-sales-service --cache-dir=/app/.turbo

# 8) Se placer dans le dossier du service ciblé
WORKDIR /app/services/escrow-sales-service

# 9) Variables d’environnement et port
ARG POSTGRES_DATABASE_URL
ARG PRISMA_DATABASE_PROVIDER
ENV POSTGRES_DATABASE_URL=${POSTGRES_DATABASE_URL}
ENV PRISMA_DATABASE_PROVIDER=${PRISMA_DATABASE_PROVIDER}
ENV NODE_ENV=production
EXPOSE 3004

# Docker health check — Kamal lit ce statut pour savoir quand le container est prêt.
# start_period = 120s pour laisser le temps à "prisma migrate deploy" + démarrage NestJS.
HEALTHCHECK --interval=15s --timeout=5s --start-period=120s --retries=3 \
  CMD wget -qO- http://localhost:3004/status || exit 1

# 10) Lancer Prisma Migrate puis le service
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/src/main"]
