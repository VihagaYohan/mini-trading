import cookie from '@fastify/cookie';
import { MAX_WATCHLIST_ITEMS } from '@mini/contracts';
import { randomBytes } from 'node:crypto';
import { connect, disconnect } from './adapters/out/postgres/connect';
import { drizzle } from 'drizzle-orm/postgres-js';
import {
  registerAuthRoutes,
  registerDemoAuthRoutes,
  registerLocalAuthRoutes,
} from './adapters/in/http/auth.routes';
import { registerWatchlistRoutes } from './adapters/in/http/watchlist.routes';
import { registerPageRoutes } from './adapters/in/http/pages.routes';
import { registerCmsMetadataRoutes } from './adapters/in/http/cms.routes';
import { GoogleIdTokens } from './adapters/out/google';
import { PostgresSessions } from './adapters/out/postgres/sessions';
import { PostgresWatchlist } from './adapters/out/postgres/watchlist';
import { PostgresPages } from './adapters/out/postgres/pages';
import { InProcessPageEvents } from './adapters/out/in-process-page-events';
import { Watchlist } from './application/watchlist';
import { Pages } from './application/pages';
import { Auth } from './application/auth';
import type { GoogleVerifier } from './application/ports/auth';
import cors from '@fastify/cors';
import Fastify, { type FastifyInstance } from 'fastify';
import { registerDeadline } from './adapters/in/http/deadline';
import { registerErrorHandling, sendError } from './adapters/in/http/errors';
import { registerStockRoutes } from './adapters/in/http/stocks.routes';
import { registerQuotesSocket } from './adapters/in/ws/quotes.socket';
import { InMemoryStockCatalog } from './adapters/out/in-memory-stock-catalog';
import { SEED_STOCKS } from './adapters/out/seed-stocks';
import { SimulatedCandleHistory } from './adapters/out/simulated-candle-history';
import { SimulatedPriceFeed } from './adapters/out/simulated-price-feed';
import { GetCandles } from './application/get-candles';
import { GetStock } from './application/get-stock';
import { ListStocks } from './application/list-stocks';
import type { Clock } from './application/ports/clock';
import { StreamQuotes } from './application/stream-quotes';
import type { Config } from './config';
import { PriceModel } from './domain/price-model';

/** Longer than one attempt to connect, shorter than the 10 s that clients wait. */
const ACCOUNT_DEADLINE_MS = 8_000;

/** Puts the layers together. Prices start to tick when the app is ready. */
export async function buildApp(
  config: Config,
  clock: Clock,
  verifier?: GoogleVerifier,
): Promise<FastifyInstance> {
  const models = new Map(
    SEED_STOCKS.map((stock) => [
      stock.symbol,
      new PriceModel({ ...stock, seed: config.SIMULATOR_SEED }),
    ]),
  );
  const catalog = new InMemoryStockCatalog(SEED_STOCKS);
  const history = new SimulatedCandleHistory(models);
  const feed = new SimulatedPriceFeed(models, clock);

  const app = Fastify({ logger: { level: config.LOG_LEVEL }, frameworkErrors: sendError });
  app.addHook('onReady', async () => feed.start(config.TICK_INTERVAL_MS));
  app.addHook('onClose', async () => feed.stop());

  const pageEvents = new InProcessPageEvents((error) =>
    app.log.error(error, 'A page event listener failed'),
  );

  registerErrorHandling(app);
  await app.register(cors, {
    origin: config.CORS_ORIGINS,
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE'],
    // `If-None-Match` on page reads needs a preflight: cache it rather than pay it on each read.
    maxAge: 600,
  });
  const demo =
    config.DEMO_AUTH_EMAIL && config.DEMO_AUTH_PASSWORD
      ? {
          email: config.DEMO_AUTH_EMAIL,
          name: config.DEMO_AUTH_NAME,
          password: config.DEMO_AUTH_PASSWORD,
        }
      : undefined;
  const signIn = Boolean(config.GOOGLE_CLIENT_IDS || config.LOCAL_AUTH_ENABLED || demo);
  if (config.DATABASE_URL && signIn) {
    await app.register(cookie);
    const sql = connect(config.DATABASE_URL, {
      instance: config.CLOUD_SQL_CONNECTION_NAME,
      statementTimeoutMs: 5_000,
    });
    app.addHook('onClose', async () => {
      await disconnect(sql);
    });
    const db = drizzle(sql);
    const sessions = new PostgresSessions(db, clock);
    const auth = new Auth(
      config.GOOGLE_CLIENT_IDS
        ? (verifier ?? new GoogleIdTokens(config.GOOGLE_CLIENT_IDS))
        : undefined,
      sessions,
      clock,
      () => randomBytes(32).toString('base64url'),
    );
    const watchlist = new Watchlist(new PostgresWatchlist(db), clock, MAX_WATCHLIST_ITEMS);
    const pages = new Pages(new PostgresPages(db, config.ALLOWED_EXTERNAL_DOMAINS), pageEvents);
    await app.register(async (scope) => {
      registerDeadline(scope, ACCOUNT_DEADLINE_MS);
      if (signIn) {
        registerAuthRoutes(scope, auth, config.CORS_ORIGINS, {
          includeGoogle: Boolean(config.GOOGLE_CLIENT_IDS),
        });
      }
      if (config.LOCAL_AUTH_ENABLED) {
        registerLocalAuthRoutes(
          scope,
          auth,
          config.CORS_ORIGINS,
          {
            subject: `local:${config.LOCAL_AUTH_EMAIL}`,
            email: config.LOCAL_AUTH_EMAIL!,
            name: config.LOCAL_AUTH_NAME,
            pictureUrl: null,
          },
          config.LOCAL_AUTH_PASSWORD,
        );
      }
      if (demo) registerDemoAuthRoutes(scope, auth, config.CORS_ORIGINS, demo);
      registerWatchlistRoutes(scope, watchlist, sessions);
      registerPageRoutes(scope, pages, sessions, config.CMS_ADMIN_EMAILS, clock);
      registerCmsMetadataRoutes(scope, pages, sessions, config.CMS_ADMIN_EMAILS, config, clock);
    });
  } else if (config.DATABASE_URL || signIn) {
    app.log.warn(
      'Accounts are off: they need DATABASE_URL and GOOGLE_CLIENT_IDS, LOCAL_AUTH_ENABLED or DEMO_AUTH_*',
    );
  }
  app.get('/health', { logLevel: 'warn' }, async () => ({ status: 'ok' }));
  registerStockRoutes(app, {
    listStocks: new ListStocks(catalog, feed, history, clock),
    getStock: new GetStock(catalog, feed),
    getCandles: new GetCandles(catalog, history, clock),
  });
  await registerQuotesSocket(app, new StreamQuotes(feed), config.MAX_SOCKETS, pageEvents);
  return app;
}
