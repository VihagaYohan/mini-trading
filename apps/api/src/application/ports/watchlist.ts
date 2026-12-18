export interface Star {
  symbol: string;
  addedAt: number;
}

export interface WatchlistStore {
  list(owner: string): Promise<Star[]>;
  // Serialize changes for this owner. Insert only missing symbols or reject the whole batch.
  insert(owner: string, stars: Star[], limit: number): Promise<{ items: Star[]; added: number }>;
  remove(owner: string, symbol: string): Promise<Star[]>;
}

export interface SessionVerifier {
  /** Return the verified account UUID, or null for invalid or expired credentials. */
  verifyAccessToken(token: string): Promise<string | null>;
}

export interface AdminSessionVerifier extends SessionVerifier {
  verifyAdminAccessToken(token: string, emails: readonly string[]): Promise<string | null>;
}
