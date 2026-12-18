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

export const cmsConfig = {
  apiUrl: parsed.VITE_API_URL?.replace(/\/$/, ''),
  googleClientId: parsed.VITE_GOOGLE_CLIENT_ID,
  localAuthEnabled: parsed.VITE_LOCAL_AUTH_ENABLED,
} as const;
