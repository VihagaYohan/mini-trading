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
    VITE_DEMO_EMAIL: optionalString,
    VITE_DEMO_PASSWORD: optionalString,
    VITE_CMS_HOME: z.preprocess(
      (value) => value === 'true' || value === '1',
      z.boolean().default(false),
    ),
  })
  .parse(import.meta.env);

// In development an unset address means the local API (`pnpm --filter @mini/api dev`). An empty
// one stays off, as the e2e tests want; a build never guesses.
const local = (name: 'VITE_API_URL' | 'VITE_WS_URL', url: string) =>
  import.meta.env.DEV && import.meta.env[name] === undefined ? url : undefined;

export const appConfig = {
  apiUrl: parsed.VITE_API_URL ?? local('VITE_API_URL', 'http://localhost:4000'),
  wsUrl: parsed.VITE_WS_URL ?? local('VITE_WS_URL', 'ws://localhost:4000/ws'),
  posthogApiKey: parsed.VITE_POSTHOG_API_KEY,
  /** The shared reviewer account (the API's DEMO_AUTH_*), shown on the sign-in dialog. Public. */
  demoAccount:
    parsed.VITE_DEMO_EMAIL && parsed.VITE_DEMO_PASSWORD
      ? { email: parsed.VITE_DEMO_EMAIL, password: parsed.VITE_DEMO_PASSWORD }
      : undefined,
  posthogHost: parsed.VITE_POSTHOG_HOST,
  // Home comes from the CMS in development unless `VITE_CMS_HOME` says otherwise.
  cmsHome: import.meta.env.VITE_CMS_HOME === undefined ? import.meta.env.DEV : parsed.VITE_CMS_HOME,
} as const;
