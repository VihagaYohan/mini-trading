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
  create(identity: GoogleIdentity, credentials: Credentials): Promise<Account>;
  rotate(token: string, now: number, next: Credentials): Promise<Account | null>;
  revoke(token: string, platform: Credentials['platform']): Promise<void>;
}
