import { UnauthenticatedError } from './errors';
import type { Credentials, GoogleVerifier, SessionStore } from './ports/auth';
import type { Clock } from './ports/clock';

type Platform = Credentials['platform'];
export const REFRESH_SECONDS = 30 * 86400;

export class Auth {
  constructor(
    private readonly google: GoogleVerifier,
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
    const identity = await this.google.verify(idToken);
    if (!identity) throw new UnauthenticatedError();
    const credentials = this.issue(platform, this.clock.now());
    return { credentials, user: await this.store.create(identity, credentials) };
  }
  async refresh(token: string, platform: Platform) {
    const now = this.clock.now();
    const credentials = this.issue(platform, now);
    const user = await this.store.rotate(token, now, credentials);
    if (!user) throw new UnauthenticatedError();
    return { credentials, user };
  }
  logout(token: string, platform: Platform) {
    return this.store.revoke(token, platform);
  }
}
