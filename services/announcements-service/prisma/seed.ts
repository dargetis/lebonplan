import 'dotenv/config';
import { PrismaClient } from './client/client';
import { seedCategories } from './seed/categories.seed';
import { parseArgs } from 'node:util';
import { execSync } from 'node:child_process';

const prisma = new PrismaClient();

type SeedEnv = 'development' | 'test' | 'production';

function getSeedEnvFromArgsOrProcess(): SeedEnv {
  const { values } = parseArgs({
    options: {
      environment: { type: 'string' },
    },
    strict: false,
    allowPositionals: true,
  });

  const fromArg = (values.environment ?? '').toString().toLowerCase();
  if (fromArg === 'production' || fromArg === 'prod') return 'production';
  if (fromArg === 'test') return 'test';
  if (fromArg === 'development' || fromArg === 'dev') return 'development';

  const fromEnv = (
    process.env.NODE_ENV ??
    process.env.APP_ENV ??
    process.env.ENVIRONMENT ??
    ''
  ).toLowerCase();
  if (fromEnv === 'production' || fromEnv === 'prod') return 'production';
  if (fromEnv === 'test') return 'test';
  return 'development';
}

function runNonProdAnnouncementSeed(): void {
  // Keep announces seed in its own file; run it as a child process so prisma/seed.ts remains lean.
  execSync('ts-node prisma/seed/announces.seed.ts', { stdio: 'inherit' });
}

async function main(): Promise<void> {
  await prisma.$connect();
  await seedCategories(prisma);
  const seedEnv = getSeedEnvFromArgsOrProcess();
  if (seedEnv === 'production') {
    console.log('Production environment detected: skipping demo announcements seed.');
  } else {
    runNonProdAnnouncementSeed();
  }
  console.log('Announcements seed completed.');
}

async function run(): Promise<void> {
  try {
    await main();
  } catch (error: unknown) {
    console.error('Announcements seed failed:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

void run(); // NOSONAR: top-level await is not enabled in this project's TypeScript config.
