# Étape 1 : Build des fichiers de l'app
FROM node:20-alpine AS builder

ARG MONGO_DATABASE_URL
ENV MONGO_DATABASE_URL=${MONGO_DATABASE_URL}

# Prépare les dépendances système pour Prisma
RUN apk add --no-cache openssl

WORKDIR /app

# Pré-installation de pnpm
RUN corepack enable && corepack prepare pnpm@10.7.1 --activate

# Copie des fichiers nécessaires AVANT le reste pour profiter du cache
COPY package.json pnpm-lock.yaml ./

RUN pnpm install

# Puis on copie tout le reste
COPY . .

# Générer le client Prisma
RUN npx prisma generate

# Build de l'app NestJS
RUN pnpm build

# Étape 2 : Image finale propre et légère
FROM node:20-alpine

WORKDIR /app

# Pré-installation de pnpm (pour exécuter à runtime si besoin)
RUN corepack enable && corepack prepare pnpm@10.7.1 --activate

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma


# Variables d'environnement pour Prisma
ARG MONGO_DATABASE_URL
ENV MONGO_DATABASE_URL=${MONGO_DATABASE_URL}

# Expose le port par défaut de NestJS
EXPOSE 3000

# Lancement de l'app avec migration à l'exécution
CMD ["sh", "-c", "npx prisma db push && node dist/main"]
