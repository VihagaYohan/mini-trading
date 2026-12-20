import {
  demoSignInRequestSchema,
  googleSignInRequestSchema,
  localAuthRequestSchema,
  refreshRequestSchema,
  sessionResponseSchema,
  type RefreshRequest,
} from '@mini/contracts';
import { createHash, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { type Auth, REFRESH_SECONDS } from '../../../application/auth';
import { RateLimitedError, UnauthenticatedError } from '../../../application/errors';
import { parseInput } from './errors';

const key = '__Host-mini-refresh';
const cookie = { httpOnly: true, secure: true, sameSite: 'none', path: '/' } as const;

export function respond(
  reply: FastifyReply,
  { user, credentials }: Awaited<ReturnType<Auth['signIn']>>,
) {
  const { platform, accessToken, accessTokenExpiresAt, refreshToken } = credentials;
  const body = sessionResponseSchema.parse({
    user: { ...user, role: 'user' },
    platform,
    accessToken,
    accessTokenExpiresAt,
    ...(platform === 'native' ? { refreshToken } : {}),
  });
  if (platform === 'web')
    reply.setCookie(key, refreshToken, { ...cookie, maxAge: REFRESH_SECONDS });
  return body;
}

function token(request: FastifyRequest, input: RefreshRequest) {
  return input.platform === 'native' ? input.refreshToken : request.cookies[key];
}

export function registerAuthRoutes(
  app: FastifyInstance,
  auth: Auth,
  origins: string[],
  options: { includeGoogle?: boolean } = {},
) {
  // SameSite=None supports separate web/API deployments. Require a trusted
  // browser origin even on login to prevent session swapping.
  function guard(request: FastifyRequest, platform: string) {
    const origin = request.headers.origin;
    if (platform === 'web' && (!origin || !origins.includes(origin)))
      throw new UnauthenticatedError();
  }
  if (options.includeGoogle ?? true) {
    app.post('/auth/google', async (request, reply) => {
      reply.header('Cache-Control', 'no-store');
      const { platform, idToken } = parseInput(googleSignInRequestSchema, request.body);
      guard(request, platform);
      return respond(reply, await auth.signIn(idToken, platform));
    });
  }
  app.post('/auth/refresh', async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    const input = parseInput(refreshRequestSchema, request.body);
    guard(request, input.platform);
    const current = token(request, input);
    if (!current) throw new UnauthenticatedError();
    return respond(reply, await auth.refresh(current, input.platform));
  });
  app.post('/auth/logout', async (request, reply) => {
    const input = parseInput(refreshRequestSchema, request.body);
    guard(request, input.platform);
    const current = token(request, input);
    if (current) await auth.logout(current, input.platform);
    if (input.platform === 'web') reply.clearCookie(key, cookie);
    return reply.code(204).send();
  });
}

const MAX_FAILURES = 10;
const FAILURE_WINDOW_MS = 60_000;

/** Compares digests of equal length, so the time taken says nothing about the secret. */
function samePassword(given: string, expected: string) {
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(given), digest(expected));
}

/** Wrong passwords per minute, from anyone: caps guessing without trusting proxy headers. */
function failureLimiter(now: () => number) {
  let failures: number[] = [];
  return {
    check() {
      const at = now();
      failures = failures.filter((time) => at - time < FAILURE_WINDOW_MS);
      if (failures.length >= MAX_FAILURES) throw new RateLimitedError();
    },
    fail(): never {
      failures.push(now());
      throw new UnauthenticatedError();
    },
  };
}

export function registerLocalAuthRoutes(
  app: FastifyInstance,
  auth: Auth,
  origins: string[],
  identity: { subject: string; email: string; name: string; pictureUrl: null },
  /** When set, the request must carry it. */
  password?: string,
  now: () => number = Date.now,
) {
  const limiter = failureLimiter(now);
  app.post('/auth/local', async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    const input = parseInput(localAuthRequestSchema, request.body);
    const origin = request.headers.origin;
    if (!origin || !origins.includes(origin)) throw new UnauthenticatedError();
    if (password) {
      limiter.check();
      if (!(input.password && samePassword(input.password, password))) limiter.fail();
    }
    return respond(reply, await auth.signInIdentity(identity, input.platform));
  });
}

/**
 * The shared reviewer account: email and password, for web and native. Its password is public, so
 * the account is an ordinary user (config refuses a CMS admin email for it).
 */
export function registerDemoAuthRoutes(
  app: FastifyInstance,
  auth: Auth,
  origins: string[],
  account: { email: string; name: string; password: string },
  now: () => number = Date.now,
) {
  const limiter = failureLimiter(now);
  const identity = {
    subject: `demo:${account.email}`,
    email: account.email,
    name: account.name,
    pictureUrl: null,
  };
  app.post('/auth/demo', async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    const input = parseInput(demoSignInRequestSchema, request.body);
    const origin = request.headers.origin;
    if (input.platform === 'web' && (!origin || !origins.includes(origin)))
      throw new UnauthenticatedError();
    limiter.check();
    // Both are compared, so a wrong email takes as long as a wrong password.
    const sameEmail = samePassword(input.email.toLowerCase(), account.email);
    const rightPassword = samePassword(input.password, account.password);
    if (!(sameEmail && rightPassword)) limiter.fail();
    return respond(reply, await auth.signInIdentity(identity, input.platform));
  });
}
