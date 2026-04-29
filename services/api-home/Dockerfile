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
RUN turbo prune api-home --docker

# --- PHASE 3: INSTALL + BUILD ------------------------------------------------
FROM base AS installer
WORKDIR /app

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nestjs \
  && chown nestjs:nodejs /app

ENV HOME=/app
USER nestjs

COPY --from=builder --chown=nestjs:nodejs /app/out/json/ ./
COPY --from=builder --chown=nestjs:nodejs /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN --mount=type=cache,target=/app/.pnpm-store,id=pnpm-store,uid=1001,gid=1001 \
  pnpm install --store-dir /app/.pnpm-store --frozen-lockfile

COPY --from=builder --chown=nestjs:nodejs /app/out/full/ ./
RUN --mount=type=cache,target=/app/.turbo,id=turbo-monorepo,uid=1001,gid=1001 \
  pnpm turbo run build --filter=api-home --cache-dir=/app/.turbo

# --- PHASE 4: RUNTIME --------------------------------------------------------
FROM nginx:1.27-alpine AS runner

COPY services/api-home/docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=installer /app/services/api-home/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
