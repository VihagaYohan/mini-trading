import { z } from 'zod';
import { cmsServiceLinkSchema } from '@mini/contracts';

/** Compared with the Origin header letter by letter, so a path or trailing slash never matches. */
const webOriginSchema = z
  .url({ protocol: /^https?$/ })
  .refine((value) => URL.canParse(value) && new URL(value).origin === value, {
    message: 'Use an origin such as https://example.com, without a path or trailing slash',
  });

const envSchema = z
  .object({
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
    CMS_ADMIN_EMAILS: z
      .string()
      .default('')
      .transform((list) =>
        list
          .split(',')
          .map((email) => email.trim().toLowerCase())
          .filter(Boolean),
      )
      .pipe(z.array(z.email())),
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    LOCAL_AUTH_ENABLED: z
      .string()
      .default('false')
      .refine((value) => value === 'true' || value === 'false', {
        message: 'Expected true or false',
      })
      .transform((value) => value === 'true'),
    LOCAL_AUTH_EMAIL: z
      .string()
      .default('')
      .refine((value) => value === '' || z.email().safeParse(value).success, {
        message: 'Expected a valid email address',
      })
      .transform((value) => (value ? value.toLowerCase() : undefined)),
    LOCAL_AUTH_NAME: z.string().min(1).default('Local CMS Admin'),
    /**
     * Protects the local sign-in with a shared password, so a demo deployment can offer it.
     * Production allows the local sign-in only with one.
     */
    LOCAL_AUTH_PASSWORD: z.string().min(16, 'Use at least 16 characters').max(256).optional(),
    /**
     * A shared reviewer account for the trading apps, signed in with email and password. The
     * password is public on purpose (README, sign-in dialog), so the account is never a CMS admin.
     */
    DEMO_AUTH_EMAIL: z
      .email()
      .transform((value) => value.toLowerCase())
      .optional(),
    DEMO_AUTH_PASSWORD: z.string().min(8, 'Use at least 8 characters').max(256).optional(),
    DEMO_AUTH_NAME: z.string().min(1).default('Demo Reviewer'),
    HOST: z.string().min(1).default('0.0.0.0'),
    PORT: z.coerce.number().int().min(0).max(65_535).default(4000),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    /** Web origins that may call the API, comma separated. The mobile app needs none. */
    CORS_ORIGINS: z
      .string()
      .default('http://localhost:5173,http://localhost:5174')
      .transform((list) => list.split(',').map((origin) => origin.trim()))
      .pipe(z.array(webOriginSchema)),
    ALLOWED_EXTERNAL_DOMAINS: z
      .string()
      .default('example.com,help.example.com')
      .transform((list) =>
        list
          .split(',')
          .map((domain) => domain.trim())
          .filter(Boolean),
      )
      .pipe(z.array(z.string().regex(/^[a-z0-9.-]+$/i))),
    // Human-facing dashboard/build links, not analytics ingestion endpoints or API keys.
    CMS_POSTHOG_URL: cmsServiceLinkSchema.optional(),
    CMS_WEB_PREVIEW_URL: cmsServiceLinkSchema.optional(),
    CMS_MOBILE_PREVIEW_URL: cmsServiceLinkSchema.optional(),
    /** Another seed gives another market. Servers with the same seed show the same prices. */
    SIMULATOR_SEED: z.coerce.number().int().default(42),
    /**
     * Open price sockets per server. Cloud Run counts each one as a running request, so this stays
     * below its concurrency limit and leaves room for REST.
     */
    MAX_SOCKETS: z.coerce.number().int().min(1).default(400),
    TICK_INTERVAL_MS: z.coerce.number().int().min(50).max(60_000).default(500),
  })
  .superRefine((config, context) => {
    if (config.NODE_ENV === 'production') {
      for (const key of [
        'CMS_POSTHOG_URL',
        'CMS_WEB_PREVIEW_URL',
        'CMS_MOBILE_PREVIEW_URL',
      ] as const) {
        const url = config[key];
        if (url && URL.canParse(url) && new URL(url).protocol !== 'https:') {
          context.addIssue({ code: 'custom', path: [key], message: 'Use HTTPS in production' });
        }
      }
    }
    if (config.DEMO_AUTH_EMAIL || config.DEMO_AUTH_PASSWORD) {
      for (const key of ['DEMO_AUTH_EMAIL', 'DEMO_AUTH_PASSWORD', 'DATABASE_URL'] as const) {
        if (!config[key]) {
          context.addIssue({
            code: 'custom',
            path: [key],
            message: 'Required for the demo account',
          });
        }
      }
      const email = config.DEMO_AUTH_EMAIL;
      if (email && (config.CMS_ADMIN_EMAILS.includes(email) || email === config.LOCAL_AUTH_EMAIL)) {
        context.addIssue({
          code: 'custom',
          path: ['DEMO_AUTH_EMAIL'],
          message: 'The demo account has a public password: it must not be a CMS admin',
        });
      }
    }
    if (!config.LOCAL_AUTH_ENABLED) return;
    if (config.NODE_ENV === 'production' && !config.LOCAL_AUTH_PASSWORD) {
      context.addIssue({
        code: 'custom',
        path: ['LOCAL_AUTH_ENABLED'],
        message: 'Local authentication needs LOCAL_AUTH_PASSWORD in production',
      });
    }
    if (!config.DATABASE_URL) {
      context.addIssue({
        code: 'custom',
        path: ['DATABASE_URL'],
        message: 'Required when LOCAL_AUTH_ENABLED is true',
      });
    }
    if (!config.LOCAL_AUTH_EMAIL) {
      context.addIssue({
        code: 'custom',
        path: ['LOCAL_AUTH_EMAIL'],
        message: 'Required when LOCAL_AUTH_ENABLED is true',
      });
    } else if (!config.CMS_ADMIN_EMAILS.includes(config.LOCAL_AUTH_EMAIL)) {
      context.addIssue({
        code: 'custom',
        path: ['LOCAL_AUTH_EMAIL'],
        message: 'Must be included in CMS_ADMIN_EMAILS',
      });
    }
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
