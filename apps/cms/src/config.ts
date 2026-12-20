import { z } from 'zod';

const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);

const parsed = z
  .object({
    VITE_API_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
    VITE_GOOGLE_CLIENT_ID: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
    VITE_LOCAL_AUTH_ENABLED: z.preprocess(
      emptyToUndefined,
      z
        .enum(['true', 'false'])
        .default('false')
        .transform((value) => value === 'true'),
    ),
  })
  .parse(import.meta.env);

// In development an unset address means the local API (`pnpm dev`), so a fresh clone needs no .env.
// An empty one stays off; a build never guesses.
const apiUrl =
  parsed.VITE_API_URL ??
  (import.meta.env.DEV && import.meta.env.VITE_API_URL === undefined
    ? 'http://localhost:4000'
    : undefined);

export const cmsConfig = {
  apiUrl: apiUrl?.replace(/\/$/, ''),
  googleClientId: parsed.VITE_GOOGLE_CLIENT_ID,
  localAuthEnabled: parsed.VITE_LOCAL_AUTH_ENABLED,
} as const;
