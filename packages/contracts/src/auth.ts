import { z } from 'zod';
import { timeSchema } from './primitives';

export const userSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  name: z.string().min(1),
  pictureUrl: z.url().nullable(),
  /** `admin` may use the CMS. */
  role: z.enum(['user', 'admin']),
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

/** Strict for web, so a refresh token can never slip into a body that scripts can read. */
export const sessionResponseSchema = z.discriminatedUnion('platform', [
  z.strictObject({ platform: z.literal('web'), ...sessionFields }),
  z.object({
    platform: z.literal('native'),
    ...sessionFields,
    refreshToken: refreshTokenSchema,
  }),
]);
export type SessionResponse = z.infer<typeof sessionResponseSchema>;
