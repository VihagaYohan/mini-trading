import { z } from 'zod';

const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);
const optionalUrl = z.preprocess(emptyToUndefined, z.string().url().optional());
const optionalString = z.preprocess(emptyToUndefined, z.string().min(1).optional());

const parsed = z
  .object({
    VITE_API_URL: optionalUrl,
    VITE_WS_URL: optionalUrl,
    VITE_POSTHOG_API_KEY: optionalString,
    VITE_POSTHOG_HOST: optionalUrl.default('https://us.i.posthog.com'),
    VITE_CMS_HOME: z.preprocess(
      (value) => value === 'true' || value === '1',
      z.boolean().default(false),
    ),
  })
  .parse(import.meta.env);

export const appConfig = {
  apiUrl: parsed.VITE_API_URL,
  wsUrl: parsed.VITE_WS_URL,
  posthogApiKey: parsed.VITE_POSTHOG_API_KEY,
  posthogHost: parsed.VITE_POSTHOG_HOST,
  cmsHome: parsed.VITE_CMS_HOME,
} as const;
