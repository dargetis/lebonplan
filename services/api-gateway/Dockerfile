# --- PHASE 1 : BASE (common setup) ---
FROM node:24-alpine AS base
RUN apk add --no-cache libc6-compat \
  && corepack enable \
  && corepack prepare pnpm@10.15.0 --activate

# --- PHASE 2 : BUILDER (prune + out/json + out/full) ---
FROM base AS builder
WORKDIR /app

# 1) Installer Turbo CLI pour prune
RUN npm install -g turbo@2

# 2) Copier tout le monorepo
COPY . .

# 3) Pruner pour n'inclure que api-gateway
RUN turbo prune api-gateway --docker

# --- PHASE 3 : FINAL (installer + build + runner fusionnés) ---
FROM base AS final
WORKDIR /app

# 4) Installer les dépendances racines (cache-friendly)
COPY --from=builder /app/out/json/ ./
COPY --from=builder /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN pnpm install --frozen-lockfile

# 5) Copier tout le code pruné (shared + service)
COPY --from=builder /app/out/full/ ./

# 6) Builder le service ciblé
RUN pnpm turbo run build --filter=api-gateway

# 7) Créer un user non-root
RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nestjs \
  && chown -R nestjs:nodejs /app

USER nestjs

# 8) Se placer dans le dossier du service ciblé
WORKDIR /app/services/api-gateway

# 9) Variables d'environnement et port
ENV NODE_ENV=production
EXPOSE 3000

# 10) Lancer le service
CMD ["node", "dist/main"]
