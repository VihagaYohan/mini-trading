import { createHash } from 'node:crypto';
import { and, eq, gt, isNotNull } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import type { Credentials, GoogleIdentity, SessionStore } from '../../../application/ports/auth';
import type { Clock } from '../../../application/ports/clock';
import type { SessionVerifier } from '../../../application/ports/watchlist';
import { appUser, refreshToken as session } from './schema';

function digest(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
function hashes(pair: Credentials) {
  return {
    refreshHash: digest(pair.refreshToken),
    accessHash: digest(pair.accessToken),
    platform: pair.platform,
    accessExpiresAt: pair.accessTokenExpiresAt,
    refreshExpiresAt: pair.refreshExpiresAt,
  };
}
function matches(token: string, platform: Credentials['platform']) {
  return and(eq(session.refreshHash, digest(token)), eq(session.platform, platform));
}
export class PostgresSessions implements SessionStore, SessionVerifier {
  constructor(
    private readonly db: PostgresJsDatabase,
    private readonly clock: Clock,
  ) {}
  create({ subject, ...profile }: GoogleIdentity, pair: Credentials) {
    return this.db.transaction(async (tx) => {
      const [account] = await tx
        .insert(appUser)
        .values({ googleSubject: subject, ...profile })
        .onConflictDoUpdate({ target: appUser.googleSubject, set: profile })
        .returning({ id: appUser.id });
      if (!account) throw new Error('Account upsert failed');
      await tx.insert(session).values({ userId: account.id, ...hashes(pair) });
      return { ...profile, id: account.id };
    });
  }
  rotate(token: string, now: number, next: Credentials) {
    return this.db.transaction(async (tx) => {
      // PostgreSQL rechecks the old digest after a competing update releases its lock.
      const [row] = await tx
        .update(session)
        .set(hashes(next))
        .where(and(matches(token, next.platform), gt(session.refreshExpiresAt, now)))
        .returning({ userId: session.userId });
      if (!row) return null;
      const [account] = await tx.select().from(appUser).where(eq(appUser.id, row.userId));
      if (!account?.googleSubject || !account.email || !account.name) return null;
      const { id, email, name, pictureUrl } = account;
      return { id, email, name, pictureUrl };
    });
  }
  async revoke(token: string, platform: Credentials['platform']) {
    await this.db.delete(session).where(matches(token, platform));
  }
  async verifyAccessToken(token: string) {
    const [row] = await this.db
      .select({ id: appUser.id })
      .from(session)
      .innerJoin(appUser, eq(session.userId, appUser.id))
      .where(
        and(
          eq(session.accessHash, digest(token)),
          gt(session.accessExpiresAt, this.clock.now()),
          isNotNull(appUser.googleSubject),
        ),
      );
    return row?.id ?? null;
  }
}
