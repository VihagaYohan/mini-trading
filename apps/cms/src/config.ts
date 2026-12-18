import { z } from 'zod';

const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);

const parsed = z
  .object({
    VITE_API_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
    VITE_GOOGLE_CLIENT_ID: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  })
  .parse(import.meta.env);

export const cmsConfig = {
  apiUrl: parsed.VITE_API_URL?.replace(/\/$/, ''),
  googleClientId: parsed.VITE_GOOGLE_CLIENT_ID,
} as const;
