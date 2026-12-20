import { Platform } from 'react-native';
import { z } from 'zod';

const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);
const optionalUrl = z.preprocess(emptyToUndefined, z.string().url().optional());
const optionalString = z.preprocess(emptyToUndefined, z.string().min(1).optional());

const envSchema = z.object({
  EXPO_PUBLIC_API_URL: optionalUrl,
  EXPO_PUBLIC_WS_URL: optionalUrl,
  EXPO_PUBLIC_POSTHOG_API_KEY: optionalString,
  EXPO_PUBLIC_POSTHOG_HOST: optionalUrl.default('https://us.i.posthog.com'),
  EXPO_PUBLIC_DEMO_EMAIL: optionalString,
  EXPO_PUBLIC_DEMO_PASSWORD: optionalString,
  STORYBOOK_ENABLED: z.preprocess(
    (value) => value === 'true' || value === '1',
    z.boolean().default(false),
  ),
  EXPO_PUBLIC_CMS_HOME: z.preprocess(
    (value) => value === 'true' || value === '1',
    z.boolean().default(false),
  ),
});

const parsedConfig = envSchema.parse({
  EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
  EXPO_PUBLIC_WS_URL: process.env.EXPO_PUBLIC_WS_URL,
  EXPO_PUBLIC_POSTHOG_API_KEY: process.env.EXPO_PUBLIC_POSTHOG_API_KEY,
  EXPO_PUBLIC_POSTHOG_HOST: process.env.EXPO_PUBLIC_POSTHOG_HOST,
  EXPO_PUBLIC_DEMO_EMAIL: process.env.EXPO_PUBLIC_DEMO_EMAIL,
  EXPO_PUBLIC_DEMO_PASSWORD: process.env.EXPO_PUBLIC_DEMO_PASSWORD,
  STORYBOOK_ENABLED: process.env.STORYBOOK_ENABLED,
  EXPO_PUBLIC_CMS_HOME: process.env.EXPO_PUBLIC_CMS_HOME,
});

// In development an unset address means the local API (`pnpm dev`), so a fresh clone needs no
// .env. The Android emulator reaches the computer at 10.0.2.2. A release build never guesses.
const localHost = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
const local = (url: string | undefined, fallback: string) =>
  url ?? (__DEV__ && process.env.NODE_ENV !== 'test' ? fallback : undefined);

export const appConfig = {
  apiUrl: local(parsedConfig.EXPO_PUBLIC_API_URL, `http://${localHost}:4000`),
  wsUrl: local(parsedConfig.EXPO_PUBLIC_WS_URL, `ws://${localHost}:4000/ws`),
  posthogApiKey: parsedConfig.EXPO_PUBLIC_POSTHOG_API_KEY,
  posthogHost: parsedConfig.EXPO_PUBLIC_POSTHOG_HOST,
  /** The shared reviewer account (the API's DEMO_AUTH_*), shown on the sign-in screen. Public. */
  demoAccount:
    parsedConfig.EXPO_PUBLIC_DEMO_EMAIL && parsedConfig.EXPO_PUBLIC_DEMO_PASSWORD
      ? {
          email: parsedConfig.EXPO_PUBLIC_DEMO_EMAIL,
          password: parsedConfig.EXPO_PUBLIC_DEMO_PASSWORD,
        }
      : undefined,
  storybookEnabled: parsedConfig.STORYBOOK_ENABLED,
  cmsHome: parsedConfig.EXPO_PUBLIC_CMS_HOME,
} as const;

// Which API a dev bundle talks to, so a stale `.env.local` or a missed `--clear` shows at once.
if (__DEV__ && process.env.NODE_ENV !== 'test') {
  console.info(`[config] API ${appConfig.apiUrl ?? 'unset'}, socket ${appConfig.wsUrl ?? 'unset'}`);
}

export type AppConfig = typeof appConfig;
