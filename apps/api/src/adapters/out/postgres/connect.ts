import postgres from 'postgres';

/** Postgres.js appends /.s.PGSQL.5432 to a directory host. */
export function connect(url: string, instance?: string, max = 10) {
  return postgres(url, instance ? { host: `/cloudsql/${instance}`, port: 5432, max } : { max });
}
