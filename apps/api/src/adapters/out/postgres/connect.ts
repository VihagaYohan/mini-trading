import postgres from 'postgres';

const CONNECT_TIMEOUT_S = 5;
const CLOSE_TIMEOUT_S = 3;

interface Options {
  /** Cloud SQL instance. Postgres.js appends /.s.PGSQL.5432 to a directory host. */
  instance?: string | undefined;
  max?: number;
  /** Postgres cancels a longer statement. Migrations and the seeder need none. */
  statementTimeoutMs?: number;
}

export function connect(url: string, { instance, max = 10, statementTimeoutMs }: Options = {}) {
  return postgres(url, {
    ...(instance ? { host: `/cloudsql/${instance}`, port: 5432 } : {}),
    max,
    connect_timeout: CONNECT_TIMEOUT_S,
    // The default waits up to 20 s between attempts, long after the database is back.
    backoff: (attempt) => Math.min(attempt * 0.25, 2),
    connection: statementTimeoutMs ? { statement_timeout: statementTimeoutMs } : {},
  });
}

/** Lets running queries finish, but does not wait for a database that stopped answering. */
export const disconnect = (client: postgres.Sql) => client.end({ timeout: CLOSE_TIMEOUT_S });
