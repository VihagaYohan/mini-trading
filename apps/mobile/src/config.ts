import { z } from 'zod';

const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);
const optionalUrl = z.preprocess(emptyToUndefined, z.string().url().optional());
const optionalString = z.preprocess(emptyToUndefined, z.string().min(1).optional());

const envSchema = z.object({
  EXPO_PUBLIC_API_URL: optionalUrl,
  EXPO_PUBLIC_WS_URL: optionalUrl,
  EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: optionalString,
  EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME: optionalString,
  EXPO_PUBLIC_POSTHOG_API_KEY: optionalString,
  EXPO_PUBLIC_POSTHOG_HOST: optionalUrl.default('https://us.i.posthog.com'),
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
  EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME: process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME,
  EXPO_PUBLIC_POSTHOG_API_KEY: process.env.EXPO_PUBLIC_POSTHOG_API_KEY,
  EXPO_PUBLIC_POSTHOG_HOST: process.env.EXPO_PUBLIC_POSTHOG_HOST,
  STORYBOOK_ENABLED: process.env.STORYBOOK_ENABLED,
  EXPO_PUBLIC_CMS_HOME: process.env.EXPO_PUBLIC_CMS_HOME,
});

export const appConfig = {
  apiUrl: parsedConfig.EXPO_PUBLIC_API_URL,
  wsUrl: parsedConfig.EXPO_PUBLIC_WS_URL,
  googleWebClientId: parsedConfig.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  googleIosUrlScheme: parsedConfig.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME,
  posthogApiKey: parsedConfig.EXPO_PUBLIC_POSTHOG_API_KEY,
  posthogHost: parsedConfig.EXPO_PUBLIC_POSTHOG_HOST,
  storybookEnabled: parsedConfig.STORYBOOK_ENABLED,
  cmsHome: parsedConfig.EXPO_PUBLIC_CMS_HOME,
} as const;

export type AppConfig = typeof appConfig;
