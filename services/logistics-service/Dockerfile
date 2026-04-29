# syntax=docker/dockerfile:1.7-labs
# --- PHASE 1 : BASE (common setup) ---
FROM node:24-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends \
    openssl \
    ca-certificates \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/* \
    && corepack enable \
    && corepack prepare pnpm@10.15.0 --activate

# --- PHASE 2 : BUILDER (prune + out/json + out/full) ---
FROM base AS builder
WORKDIR /app

# 1) Installer Turbo CLI pour prune
RUN npm install -g turbo@2

# 2) Copier tout le monorepo
COPY . .

# 3) Pruner pour n’inclure que logistics-service
RUN turbo prune logistics-service --docker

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
  pnpm turbo run build --filter=logistics-service --cache-dir=/app/.turbo

# 7) Copier le script d'initialisation de base de données
COPY --chown=nestjs:nodejs docker/drizzle-db-init.sh /app/docker/drizzle-db-init.sh
RUN chmod +x /app/docker/drizzle-db-init.sh

# 9) Se placer dans le dossier du service ciblé
WORKDIR /app/services/logistics-service

# 10) Variables d'environnement et port
ARG POSTGRES_DATABASE_URL
ARG PRISMA_DATABASE_PROVIDER
ENV POSTGRES_DATABASE_URL=${POSTGRES_DATABASE_URL}
ENV PRISMA_DATABASE_PROVIDER=${PRISMA_DATABASE_PROVIDER}
ENV NODE_ENV=production
EXPOSE 3005

# 11) Initialiser la base de données, lancer Drizzle Migrate puis le service
CMD ["sh", "-c", "/app/docker/drizzle-db-init.sh && cd /app/services/logistics-service && npx drizzle-kit migrate && node dist/src/main"]
