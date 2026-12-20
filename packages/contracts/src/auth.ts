import { z } from 'zod';
import { httpsUrlSchema, timeSchema } from './primitives';

export const userSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  name: z.string().min(1),
  pictureUrl: httpsUrlSchema.nullable(),
  /**
   * `admin` may use the CMS. A role added after this app was built reads as `user`, the least
   * powerful one. For display only: the API checks its own records.
   */
  role: z.enum(['user', 'admin']).catch('user'),
});
export type User = z.infer<typeof userSchema>;

/** Decides how the refresh token travels: httpOnly cookie on web, response body on native. */
export const authPlatformSchema = z.enum(['web', 'native']);
export type AuthPlatform = z.infer<typeof authPlatformSchema>;

export const googleSignInRequestSchema = z.object({
  idToken: z.string().min(1),
  platform: authPlatformSchema,
});
export type GoogleSignInRequest = z.infer<typeof googleSignInRequestSchema>;

export const localAuthRequestSchema = z.object({
  platform: z.literal('web'),
  /** Required when the API sets LOCAL_AUTH_PASSWORD, as on a demo deployment. */
  password: z.string().min(1).max(256).optional(),
});
export type LocalAuthRequest = z.infer<typeof localAuthRequestSchema>;

/**
 * The shared reviewer account of a demo deployment (DEMO_AUTH_*). Its password is public on
 * purpose, so this account is never a CMS admin.
 */
export const demoSignInRequestSchema = z.object({
  platform: authPlatformSchema,
  email: z.string().trim().min(1).max(320),
  password: z.string().min(1).max(256),
});
export type DemoSignInRequest = z.infer<typeof demoSignInRequestSchema>;

const refreshTokenSchema = z.string().min(1);

/** Also used for sign-out. Web sends no token: the cookie carries it. */
export const refreshRequestSchema = z.discriminatedUnion('platform', [
  z.object({ platform: z.literal('web') }),
  z.object({ platform: z.literal('native'), refreshToken: refreshTokenSchema }),
]);
export type RefreshRequest = z.infer<typeof refreshRequestSchema>;

const sessionFields = {
  user: userSchema,
  accessToken: z.string().min(1),
  accessTokenExpiresAt: timeSchema,
};

/** On web a refresh token is an error: page scripts could read it from the body. */
export const sessionResponseSchema = z.discriminatedUnion('platform', [
  z.object({
    platform: z.literal('web'),
    ...sessionFields,
    refreshToken: z.never().optional(),
  }),
  z.object({
    platform: z.literal('native'),
    ...sessionFields,
    refreshToken: refreshTokenSchema,
  }),
]);
export type SessionResponse = z.infer<typeof sessionResponseSchema>;
