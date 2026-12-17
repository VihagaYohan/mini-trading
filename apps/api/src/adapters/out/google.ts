import { userSchema } from '@mini/contracts';
import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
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
