import type { ErrorCode, ErrorResponse } from '@mini/contracts';
import type { FastifyError, FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { z } from 'zod';
import { DeadlineError } from './deadline';
import {
  StockNotFoundError,
  ForbiddenError,
  UnauthenticatedError,
  PageConflictError,
  PageReleaseValidationError,
  PageNotFoundError,
  RateLimitedError,
  UnavailableError,
  WatchlistFullError,
} from '../../../application/errors';

export class ValidationError extends Error {
  constructor(readonly issues: { path: string; message: string }[]) {
    super('The request is not valid');
    this.name = 'ValidationError';
  }
}

/** Parses client input, or answers 400 with the fields that were wrong. */
export function parseInput<T>(schema: z.ZodType<T>, input: unknown): T {
  const { success, data, error } = schema.safeParse(input);
  if (success) return data;
  throw new ValidationError(
    error.issues.map(({ path, message }) => ({ path: path.join('.'), message })),
  );
}

interface Failure {
  status: number;
  code: ErrorCode;
  message: string;
  issues?: ErrorResponse['error']['issues'];
}

function describe(error: FastifyError | Error): Failure {
  if (error instanceof UnauthenticatedError)
    return { status: 401, code: 'unauthenticated', message: 'Valid session required' };
  if (error instanceof ForbiddenError)
    return { status: 403, code: 'forbidden', message: 'Admin access required' };
  if (error instanceof PageConflictError)
    return { status: 409, code: 'conflict', message: error.message };
  if (error instanceof RateLimitedError)
    return { status: 429, code: 'rate_limited', message: 'Too many attempts, try again later' };
  if (error instanceof UnavailableError)
    return { status: 503, code: 'internal', message: 'Try again in a moment' };
  if (error instanceof WatchlistFullError)
    return { status: 409, code: 'conflict', message: 'Watchlist limit exceeded' };
  if (error instanceof ValidationError || error instanceof PageReleaseValidationError) {
    const { message, issues } = error;
    return { status: 400, code: 'validation_failed', message, issues };
  }
  if (error instanceof StockNotFoundError) {
    return { status: 404, code: 'not_found', message: error.message };
  }
  if (error instanceof PageNotFoundError)
    return { status: 404, code: 'not_found', message: 'Page not found' };
  // Raised by Fastify itself, such as a malformed URL.
  if ('statusCode' in error && error.statusCode && error.statusCode < 500) {
    return { status: error.statusCode, code: 'validation_failed', message: error.message };
  }
  return { status: 500, code: 'internal', message: 'Something went wrong' };
}

/** Failed queries carry their parameters in the message and stack: emails, names and digests. */
function loggable(error: Error): object {
  if (!('query' in error && 'params' in error)) return error;
  const { code, table_name, constraint_name } = (error.cause ?? {}) as Record<string, unknown>;
  return { failedQuery: error.query, code, table: table_name, constraint: constraint_name };
}

/** Also the `frameworkErrors` option: Fastify skips the error handler for malformed URLs. */
export function sendError(
  error: FastifyError | Error,
  request: FastifyRequest,
  reply: FastifyReply,
): void {
  const { status, code, message, issues } = describe(error);
  if (status === 401) void reply.header('WWW-Authenticate', 'Bearer');
  // A full server or an outage elsewhere is expected. It must not bury our own bugs.
  const expected = error instanceof UnavailableError && !(error instanceof DeadlineError);
  if (expected) request.log.warn(error);
  else if (status >= 500) request.log.error(loggable(error));
  const body: ErrorResponse = { error: { code, message, requestId: request.id, issues } };
  void reply.status(status).send(body);
}

export function registerErrorHandling(app: FastifyInstance): void {
  app.setErrorHandler<FastifyError | Error>(sendError);
  app.setNotFoundHandler((request, reply) => {
    const message = `No route ${request.method} ${request.url.split('?')[0]}`;
    const body: ErrorResponse = { error: { code: 'not_found', message, requestId: request.id } };
    return reply.status(404).send(body);
  });
}
