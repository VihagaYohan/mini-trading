import { userSchema } from '@mini/contracts';
import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { UnavailableError } from '../../application/errors';
import type { GoogleVerifier } from '../../application/ports/auth';

const claims = z.object({
  sub: z.string().trim().min(1),
  email_verified: z.literal(true),
  email: userSchema.shape.email,
  name: userSchema.shape.name.optional(),
  picture: userSchema.shape.pictureUrl.optional(),
  exp: z.number().int(),
});

export class GoogleIdTokens implements GoogleVerifier {
  constructor(
    private readonly audience: string[],
    private readonly client = new OAuth2Client(),
  ) {}

  async verify(idToken: string) {
    try {
      // Cached by the library. Asked for first, so that a Google outage is not a wrong login.
      await this.client.getFederatedSignonCertsAsync();
    } catch (cause) {
      throw new UnavailableError('Google signing keys could not be loaded', { cause });
    }
    try {
      const ticket = await this.client.verifyIdToken({ idToken, audience: this.audience });
      const data = claims.parse(ticket.getPayload());
      if (data.exp * 1000 <= Date.now()) return null;
      return {
        subject: data.sub,
        email: data.email,
        name: data.name ?? data.email,
        pictureUrl: data.picture ?? null,
      };
    } catch {
      // Library errors can contain the raw ID token.
      return null;
    }
  }
}
