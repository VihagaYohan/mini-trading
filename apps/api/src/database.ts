import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { connect, disconnect } from './adapters/out/postgres/connect';
import { z } from 'zod';
import { seedMarket, seedStocks } from './adapters/out/postgres/seed';
import { seedCmsPages } from './adapters/out/postgres/seed-cms';
import { loadConfig } from './config';

const url = z.url({ protocol: /^postgres(ql)?$/ }).safeParse(process.env.DATABASE_URL);
if (!url.success) throw new Error('Set DATABASE_URL to a Postgres connection URL');
const target = new URL(url.data);
if (!target.hostname || target.pathname.length < 2) {
  throw new Error('DATABASE_URL must specify a host and database');
}
const command = z.enum(['migrate', 'seed', 'seed-cms']).parse(process.argv[2]);
const config = loadConfig(process.env);
const client = connect(url.data, { instance: config.CLOUD_SQL_CONNECTION_NAME, max: 1 });
try {
  const db = drizzle(client);
  if (command === 'migrate') {
    await migrate(db, { migrationsFolder: './drizzle' });
    await seedStocks(db);
  } else if (command === 'seed') await seedMarket(db, config.SIMULATOR_SEED);
  else await seedCmsPages(db);
} finally {
  await disconnect(client);
}
