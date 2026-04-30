import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: process.env.POSTGRES_DATABASE_URL ?? '',
  },
  migrations: {
    path: 'prisma/migrations',
    seed: 'pnpm exec ts-node prisma/seed.ts',
  },
});
