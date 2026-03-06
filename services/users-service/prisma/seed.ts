import 'dotenv/config';
import {
  PrismaClient
} from './client/client';
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { PrismaPg } from '@prisma/adapter-pg';
import { parseArgs } from 'node:util';
import { seedRoles } from './seed/roles.seed';
import { seedAdminUser } from './seed/admin.seed';
import { seedDevUsers } from './seed/dev-users.seed';

const connectionString = process.env.POSTGRES_DATABASE_URL;
if (!connectionString) {
  throw new Error('POSTGRES_DATABASE_URL is required.');
}

// @prisma/adapter-pg has loose typings; connectionString is validated above
/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call */
const adapter = new PrismaPg({ connectionString });
export const prisma = new PrismaClient({ adapter });
/* eslint-enable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call */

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

const seedEnv: SeedEnv = getSeedEnvFromArgsOrProcess();

function isProductionEnv(): boolean {
  return seedEnv === 'production';
}

async function askPasswordIfMissing(): Promise<string> {
  const fromEnv = process.env.ADMIN_SEED_PASSWORD ?? process.env.SEED_ADMIN_PASSWORD;
  if (fromEnv && fromEnv.trim().length > 0) {
    return fromEnv.trim();
  }

  // Prisma lance le seed en sous-processus, donc pas de TTY (surtout sous Windows).
  if (!process.stdin.isTTY) {
    if (isProductionEnv()) {
      throw new Error(
        'Admin password is required in production. Set ADMIN_SEED_PASSWORD (or SEED_ADMIN_PASSWORD).',
      );
    }

    console.warn('Non-interactive mode: using default password "password".');
    return 'password';
  }

  const rl = createInterface({ input, output });
  try {
    const pwd = (await rl.question(
      'Enter password for admin@lebonplan.cm (or Ctrl+C to abort): ',
    )).trim();

    if (!pwd) {
      throw new Error(
        'Admin password is required. Set ADMIN_SEED_PASSWORD (or SEED_ADMIN_PASSWORD) or provide it interactively.',
      );
    }

    return pwd;
  } finally {
    rl.close();
  }
}


async function main() {
  const password = await askPasswordIfMissing();
  console.log('Password received, connecting to DB and seeding...');

  await prisma.$connect();
  await seedRoles(prisma);
  await seedAdminUser(prisma, password);
  console.log('Core users seed completed: roles ensured and admin@lebonplan.cm upserted.');
  if (isProductionEnv()) {
    console.log('Production environment detected: skipping dev users seed.');
  } else {
    await seedDevUsers(prisma, password);
  }
}
async function run(): Promise<void> {
  try {
    await main();
  } catch (error: unknown) {
    console.error('Users seed failed:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

void run(); // NOSONAR: top-level await is not enabled in this project's TypeScript config.
