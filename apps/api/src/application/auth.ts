import { UnauthenticatedError } from './errors';
import type { Credentials, GoogleIdentity, GoogleVerifier, SessionStore } from './ports/auth';
import type { Clock } from './ports/clock';

type Platform = Credentials['platform'];
export const REFRESH_SECONDS = 30 * 86400;
/** Sign in again after this, even when the app is used every day. */
const FAMILY_MS = 90 * 86400_000;
/** Covers two tabs that refresh together, and a retry after the response got lost. */
const REUSE_GRACE_MS = 30_000;

export class Auth {
  constructor(
    private readonly google: GoogleVerifier | undefined,
    private readonly store: SessionStore,
    private readonly clock: Clock,
    private readonly token: () => string,
  ) {}

  private issue(platform: Platform, now: number): Credentials {
    return {
      platform,
      accessToken: this.token(),
      refreshToken: this.token(),
      accessTokenExpiresAt: now + 15 * 60_000,
      refreshExpiresAt: now + REFRESH_SECONDS * 1000,
    };
  }
  async signIn(idToken: string, platform: Platform) {
    if (!this.google) throw new UnauthenticatedError();
    const identity = await this.google.verify(idToken);
    if (!identity) throw new UnauthenticatedError();
    return this.signInIdentity(identity, platform);
  }

  async signInIdentity(identity: GoogleIdentity, platform: Platform) {
    const now = this.clock.now();
    const credentials = this.issue(platform, now);
    const user = await this.store.create(identity, credentials, now + FAMILY_MS);
    return { credentials, user };
  }
  async refresh(token: string, platform: Platform) {
    const now = this.clock.now();
    const credentials = this.issue(platform, now);
    const user = await this.store.rotate(token, now, credentials, REUSE_GRACE_MS);
    if (!user) throw new UnauthenticatedError();
    return { credentials, user };
  }
  logout(token: string, platform: Platform) {
    return this.store.revoke(token, platform);
  }
}
