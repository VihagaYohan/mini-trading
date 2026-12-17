import type { FastifyInstance } from 'fastify';
import { UnavailableError } from '../../../application/errors';

/**
 * Answers 503 when a route registered after this takes too long. The database driver limits each
 * connection and statement, but not how long a request waits for its turn during an outage.
 * The work itself goes on and may still succeed, so callers must treat a 503 as "unknown".
 */
export function registerDeadline(scope: FastifyInstance, milliseconds: number): void {
  scope.addHook('onRoute', (route) => {
    const { handler } = route;
    route.handler = async function (request, reply) {
      let timer: NodeJS.Timeout | undefined;
      const deadline = new Promise((_, reject) => {
        const error = new UnavailableError(`No result within ${milliseconds} ms`);
        timer = setTimeout(() => reject(error), milliseconds);
      });
      try {
        return await Promise.race([handler.call(this, request, reply), deadline]);
      } finally {
        clearTimeout(timer);
      }
    };
  });
}
