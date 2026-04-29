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

# 3) Pruner pour n'inclure que announcements-service
RUN turbo prune announcements-service --docker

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
  cd services/announcements-service && npx prisma generate \
  && cd ../../ && pnpm turbo run build --filter=announcements-service --cache-dir=/app/.turbo

# 8) Se placer dans le dossier du service ciblé
WORKDIR /app/services/announcements-service

# 9) Variables d'environnement et port
ARG MONGO_DATABASE_URL
ENV MONGO_DATABASE_URL=${MONGO_DATABASE_URL}
ENV NODE_ENV=production
EXPOSE 3000

# 10) Lancer Prisma DB Push puis le service (MongoDB uses db push)
CMD ["sh", "-c", "npx prisma db push && node dist/src/main"]
