# --- PHASE 1: BASE -----------------------------------------------------------
FROM node:20-alpine AS base
RUN apk add --no-cache libc6-compat \
  && corepack enable \
  && corepack prepare pnpm@10.15.0 --activate

# --- PHASE 2: PRUNE MONOREPO -------------------------------------------------
FROM base AS builder
WORKDIR /app

RUN npm install -g turbo@^2

COPY . .
RUN set -eux; \
  echo '=== DEBUG: pwd ==='; \
  pwd; \
  echo '=== DEBUG: root listing ==='; \
  ls -la; \
  echo '=== DEBUG: services listing ==='; \
  ls -la services || true; \
  echo '=== DEBUG: admin-app listing ==='; \
  ls -la services/admin-app || true; \
  echo '=== DEBUG: root package.json (head) ==='; \
  sed -n '1,120p' package.json || true; \
  echo '=== DEBUG: run turbo prune ==='; \
  turbo prune admin-app --docker; \
  echo '=== DEBUG: prune result - out tree (files) ==='; \
  find out -maxdepth 6 -type f | sort | head -n 400 || true; \
  echo '=== DEBUG: prune result - out/json root ==='; \
  ls -la out/json || true; \
  echo '=== DEBUG: prune result - out/full root ==='; \
  ls -la out/full || true; \
  echo '=== DEBUG: prune result - out/json/package.json ==='; \
  sed -n '1,200p' out/json/package.json || true; \
  echo '=== DEBUG: prune result - out/pnpm-workspace.yaml ==='; \
  sed -n '1,200p' out/pnpm-workspace.yaml || true; \
  echo '=== DEBUG: prune result - out/pnpm-lock.yaml (head) ==='; \
  sed -n '1,120p' out/pnpm-lock.yaml || true; \
  echo '=== DEBUG STOP (forced failure after inspection) ==='; \
  exit 1

# --- PHASE 3: INSTALL + BUILD ------------------------------------------------
FROM base AS installer
WORKDIR /app

COPY --from=builder /app/out/json/ ./
COPY --from=builder /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN pnpm install --frozen-lockfile

COPY --from=builder /app/out/full/ ./

# Next standalone output for a lean runtime image
ENV NEXT_STANDALONE=1
RUN pnpm turbo run build --filter=admin-app

# Keep only runtime assets needed by Next standalone
RUN mkdir -p /app/standalone/services/admin-app/.next \
  && cp -R /app/services/admin-app/.next/standalone/. /app/standalone \
  && cp -R /app/services/admin-app/public /app/standalone/services/admin-app/public \
  && cp -R /app/services/admin-app/.next/static /app/standalone/services/admin-app/.next/static

# --- PHASE 4: RUNTIME --------------------------------------------------------
FROM node:20-alpine AS runner
RUN apk add --no-cache libc6-compat

WORKDIR /app

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

COPY --from=installer --chown=nextjs:nodejs /app/standalone ./

USER nextjs

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV NEXT_TELEMETRY_DISABLED=1

EXPOSE 3000

WORKDIR /app/services/admin-app
CMD ["node", "server.js"]
