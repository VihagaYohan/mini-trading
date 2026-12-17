import { z } from 'zod';

const envSchema = z.object({
  CLOUD_SQL_CONNECTION_NAME: z
    .string()
    .regex(/^[a-z0-9-]+:[a-z0-9-]+:[a-z0-9-]+$/)
    .optional(),
  DATABASE_URL: z
    .url({ protocol: /^postgres(ql)?$/ })
    .refine((value) => {
      if (!URL.canParse(value)) return false;
      const url = new URL(value);
      return !!url.hostname && url.pathname.length > 1;
    })
    .optional(),
  GOOGLE_CLIENT_IDS: z
    .string()
    .transform((value) => value.split(',').map((id) => id.trim()))
    .pipe(z.array(z.string().regex(/^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/)))
    .optional(),
  HOST: z.string().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().min(0).max(65_535).default(4000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  /** Web origins that may call the API, comma separated. The mobile app needs none. */
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173,http://localhost:5174')
    .transform((list) => list.split(',').map((origin) => origin.trim()))
    .pipe(z.array(z.url({ protocol: /^https?$/ }))),
  /** Another seed gives another market. Servers with the same seed show the same prices. */
  SIMULATOR_SEED: z.coerce.number().int().default(42),
  TICK_INTERVAL_MS: z.coerce.number().int().min(50).max(60_000).default(500),
});
export type Config = z.infer<typeof envSchema>;

export function loadConfig(env: Record<string, string | undefined>): Config {
  // An empty variable (`PORT=`) means "not set".
  const set = Object.fromEntries(Object.entries(env).filter(([, value]) => value !== ''));
  const { data, error } = envSchema.safeParse(set);
  if (data) return data;
  const problems = error.issues.map(({ path, message }) => `  ${path.join('.')}: ${message}`);
  throw new Error(`Invalid environment:\n${problems.join('\n')}`);
}
