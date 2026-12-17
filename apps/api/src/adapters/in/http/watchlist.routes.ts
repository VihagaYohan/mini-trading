import {
  watchlistResponseSchema,
  watchlistItemParamsSchema,
  mergeWatchlistRequestSchema,
  mergeWatchlistResponseSchema,
} from '@mini/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { UnauthenticatedError } from '../../../application/errors';
import type { SessionVerifier } from '../../../application/ports/watchlist';
import type { Watchlist } from '../../../application/watchlist';
import { parseInput } from './errors';

export function registerWatchlistRoutes(
  app: FastifyInstance,
  watchlist: Watchlist,
  sessions: SessionVerifier,
): void {
  async function owner(request: FastifyRequest) {
    const token = /^Bearer +([^\s,]+)$/i.exec(request.headers.authorization ?? '')?.[1];
    const id = token && (await sessions.verifyAccessToken(token));
    if (!id) throw new UnauthenticatedError();
    return id;
  }
  app.get('/watchlist', async (request) => {
    const items = await watchlist.list(await owner(request));
    return watchlistResponseSchema.parse({ items });
  });
  app.put('/watchlist/:symbol', async (request) => {
    const id = await owner(request);
    const { symbol } = parseInput(watchlistItemParamsSchema, request.params);
    return watchlistResponseSchema.parse({ items: await watchlist.add(id, symbol) });
  });
  app.delete('/watchlist/:symbol', async (request) => {
    const id = await owner(request);
    const { symbol } = parseInput(watchlistItemParamsSchema, request.params);
    return watchlistResponseSchema.parse({ items: await watchlist.remove(id, symbol) });
  });
  app.post('/watchlist/merge', async (request) => {
    const id = await owner(request);
    const { items } = parseInput(mergeWatchlistRequestSchema, request.body);
    return mergeWatchlistResponseSchema.parse(await watchlist.merge(id, items));
  });
}
