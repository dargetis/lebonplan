# syntax=docker/dockerfile:1.7-labs
#
# Dockerfile optimisé multi-stage.
#
# Architecture :
#   1. base       : image Node + pnpm partagée (réutilisée à 4 endroits → cache layer maximisé)
#   2. pruner     : turbo prune → produit `out/json` (lockfile + package.json) et `out/full` (sources)
#   3. builder    : pnpm install (toutes les deps) + prisma generate + nest build
#   4. deps-prod  : pnpm install --prod uniquement → node_modules sans devDeps (~5x plus petit)
#   5. runtime    : image FINALE, contient uniquement dist/ + node_modules prod + client Prisma
#
# Gains :
# - Pas de TS, ts-jest, eslint, testcontainers, @nestjs/cli, etc. en prod
# - Pas de turbo cache, pnpm store, sources .ts dans l'image finale
# - Layer "deps-prod" indépendante du code → cachée tant que les deps ne changent pas

# === Stage 1 : base ========================================================
FROM node:24-alpine AS base
RUN apk add --no-cache openssl libc6-compat \
  && corepack enable \
  && corepack prepare pnpm@10.15.0 --activate
ENV PNPM_HOME=/pnpm
ENV PATH="${PNPM_HOME}:${PATH}"

# === Stage 2 : pruner ======================================================
FROM base AS pruner
WORKDIR /app
RUN npm install -g turbo@2
COPY . .
RUN turbo prune announcements-service --docker

# === Stage 3 : builder (full deps, build TS, generate Prisma) ==============
FROM base AS builder
WORKDIR /app

COPY --from=pruner /app/out/json/ ./
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store \
  pnpm config set store-dir /pnpm-store \
  && pnpm install --frozen-lockfile

COPY --from=pruner /app/out/full/ ./

# prisma generate produit `services/announcements-service/prisma/client/`
# (output configuré dans schema.prisma) — on le garde pour la stage runtime.
RUN --mount=type=cache,id=turbo-cache,target=/app/.turbo \
  cd services/announcements-service && npx prisma generate \
  && cd ../.. && pnpm turbo run build --filter=announcements-service --cache-dir=/app/.turbo

# === Stage 4 : deps-prod (production-only deps) ============================
# Identique au builder pour la layer initiale `pnpm install`, mais on relance
# avec --prod pour purger les devDeps. Réutilise le même pnpm-store cache.
FROM base AS deps-prod
WORKDIR /app
COPY --from=pruner /app/out/json/ ./
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store \
  pnpm config set store-dir /pnpm-store \
  && pnpm install --frozen-lockfile --prod --ignore-scripts

# === Stage 5 : runtime (image finale minimaliste) ==========================
FROM base AS runtime
WORKDIR /app

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nestjs \
  && chown nestjs:nodejs /app

ENV HOME=/app
ENV NODE_ENV=production

# 1) Manifests (nécessaires pour `pnpm` et résolution des workspaces).
COPY --from=builder --chown=nestjs:nodejs /app/package.json /app/pnpm-workspace.yaml /app/pnpm-lock.yaml ./
COPY --from=builder --chown=nestjs:nodejs /app/services/announcements-service/package.json ./services/announcements-service/

# 2) node_modules production-only (root + service + packages partagés).
COPY --from=deps-prod --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=deps-prod --chown=nestjs:nodejs /app/services/announcements-service/node_modules ./services/announcements-service/node_modules

# 3) Code compilé du service + client Prisma + manifest service.
COPY --from=builder --chown=nestjs:nodejs /app/services/announcements-service/dist ./services/announcements-service/dist
COPY --from=builder --chown=nestjs:nodejs /app/services/announcements-service/prisma ./services/announcements-service/prisma

# 4) Packages partagés en mode "compilé" (le service les require via workspace symlinks).
#    On copie les `dist/` et `package.json` de chaque shared utilisé. Si tu ajoutes
#    un nouveau shared, ajoute son COPY ici.
COPY --from=builder --chown=nestjs:nodejs /app/packages ./packages

USER nestjs
WORKDIR /app/services/announcements-service

EXPOSE 3000

# `prisma db push --skip-generate` : on ne re-génère pas le client (déjà copié).
# Le CLI Prisma est embarqué dans les deps runtime du service ; on évite `npx`
# qui téléchargerait potentiellement une autre major au démarrage.
# Utile uniquement si la collection n'existe pas encore — `prisma migrate deploy`
# n'existe pas pour MongoDB.
CMD ["sh", "-c", "pnpm exec prisma db push --skip-generate && node dist/src/main"]
