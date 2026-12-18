import { createHash, randomUUID } from 'node:crypto';
import { and, eq, gt, inArray, isNotNull, isNull, lte } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import type { Credentials, GoogleIdentity, SessionStore } from '../../../application/ports/auth';
import type { Clock } from '../../../application/ports/clock';
import type { AdminSessionVerifier } from '../../../application/ports/watchlist';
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
export class PostgresSessions implements SessionStore, AdminSessionVerifier {
  constructor(
    private readonly db: PostgresJsDatabase,
    private readonly clock: Clock,
  ) {}
  create({ subject, ...profile }: GoogleIdentity, pair: Credentials, familyExpiresAt: number) {
    return this.db.transaction(async (tx) => {
      const [account] = await tx
        .insert(appUser)
        .values({ googleSubject: subject, ...profile })
        .onConflictDoUpdate({ target: appUser.googleSubject, set: profile })
        .returning({ id: appUser.id });
      if (!account) throw new Error('Account upsert failed');
      const family = { userId: account.id, familyId: randomUUID(), familyExpiresAt };
      await tx.insert(session).values({ ...family, ...hashes(pair) });
      return { ...profile, id: account.id };
    });
  }

  rotate(token: string, now: number, next: Credentials, graceMs: number) {
    return this.change(token, next.platform, async (tx, row, account) => {
      if (row.refreshExpiresAt <= now) return null;
      if (row.replacedAt !== null && now - row.replacedAt > graceMs) {
        await tx.delete(session).where(eq(session.familyId, row.familyId));
        return null;
      }
      const { googleSubject, email, name, pictureUrl, id } = account;
      if (!googleSubject || !email || !name) return null;

      const { userId, familyId, familyExpiresAt, refreshHash } = row;
      await tx
        .update(session)
        .set({ replacedAt: now })
        .where(and(eq(session.refreshHash, refreshHash), isNull(session.replacedAt)));
      await tx.insert(session).values({
        ...hashes(next),
        userId,
        familyId,
        familyExpiresAt,
        refreshExpiresAt: Math.min(next.refreshExpiresAt, familyExpiresAt),
      });
      await tx
        .delete(session)
        .where(and(eq(session.userId, userId), lte(session.refreshExpiresAt, now)));
      return { id, email, name, pictureUrl };
    });
  }

  async revoke(token: string, platform: Credentials['platform']) {
    await this.change(token, platform, async (tx, row) => {
      await tx.delete(session).where(eq(session.familyId, row.familyId));
      return null;
    });
  }

  /**
   * Runs one change per account at a time. Without the lock, a sign-out could miss the pair that a
   * refresh in another tab is just adding.
   */
  private change<T>(
    token: string,
    platform: Credentials['platform'],
    apply: (
      tx: PostgresJsDatabase,
      row: typeof session.$inferSelect,
      account: typeof appUser.$inferSelect,
    ) => Promise<T | null>,
  ) {
    return this.db.transaction(async (tx) => {
      const find = () => tx.select().from(session).where(matches(token, platform));
      const [found] = await find();
      if (!found) return null;
      const [account] = await tx
        .select()
        .from(appUser)
        .where(eq(appUser.id, found.userId))
        .for('no key update');
      // Read again: it may have changed while this waited for the lock.
      const [row] = await find();
      return row && account ? apply(tx, row, account) : null;
    });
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

  async verifyAdminAccessToken(token: string, emails: readonly string[]) {
    if (!emails.length) return null;
    const [row] = await this.db
      .select({ id: appUser.id })
      .from(session)
      .innerJoin(appUser, eq(session.userId, appUser.id))
      .where(
        and(
          eq(session.accessHash, digest(token)),
          gt(session.accessExpiresAt, this.clock.now()),
          isNotNull(appUser.googleSubject),
          inArray(appUser.email, emails),
        ),
      );
    return row?.id ?? null;
  }
}
