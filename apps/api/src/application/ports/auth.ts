export interface GoogleIdentity {
  subject: string;
  email: string;
  name: string;
  pictureUrl: string | null;
}
export interface GoogleVerifier {
  verify(idToken: string): Promise<GoogleIdentity | null>;
}

export interface Credentials {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: number;
  refreshExpiresAt: number;
  platform: 'web' | 'native';
}
export interface Account extends Omit<GoogleIdentity, 'subject'> {
  id: string;
}
export interface SessionStore {
  /** Starts a family of credentials that ends at `familyExpiresAt`, however often it is renewed. */
  create(
    identity: GoogleIdentity,
    credentials: Credentials,
    familyExpiresAt: number,
  ): Promise<Account>;
  /**
   * Adds `next` to the family of `token`. A token that was replaced more than `graceMs` ago was
   * probably copied: null, and the family ends. Null also for unknown and expired tokens.
   */
  rotate(token: string, now: number, next: Credentials, graceMs: number): Promise<Account | null>;
  /** Ends the family of `token`. */
  revoke(token: string, platform: Credentials['platform']): Promise<void>;
}
