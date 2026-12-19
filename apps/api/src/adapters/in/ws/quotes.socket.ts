import websocket from '@fastify/websocket';
import {
  type ServerMessage,
  parseClientMessage,
  quoteSchema,
  serverMessageSchema,
  tickSchema,
} from '@mini/contracts';
import type { FastifyInstance } from 'fastify';
import { WebSocket } from 'ws';
import { z } from 'zod';
import { UnavailableError } from '../../../application/errors';
import type { PageEventSource } from '../../../application/ports/page-events';
import type { StreamQuotes } from '../../../application/stream-quotes';

const MAX_MESSAGE_BYTES = 16 * 1024;
/** A client this far behind will not catch up. It reconnects and gets a fresh snapshot. */
const MAX_UNSENT_BYTES = 1024 * 1024;
const HEARTBEAT_MS = 30_000;
const CLOSE_TIMEOUT_MS = 2_000;

const GOING_AWAY = 1001;

/** The contract drops invalid items silently, which suits apps. Here they are our own bug. */
const outgoingSchema = z.union([
  z.object({ type: z.literal('snapshot'), quotes: z.array(quoteSchema) }),
  z.object({ type: z.literal('tick'), ticks: z.array(tickSchema) }),
  serverMessageSchema.refine(({ type }) => type !== 'snapshot' && type !== 'tick'),
]);

export async function registerQuotesSocket(
  app: FastifyInstance,
  streamQuotes: StreamQuotes,
  maxSockets: number,
  /** Without accounts there is no CMS, so nothing to announce. */
  pageEvents?: PageEventSource,
): Promise<void> {
  await app.register(websocket, {
    options: { maxPayload: MAX_MESSAGE_BYTES },
    // Runs before the HTTP server stops, which would otherwise wait for open sockets.
    preClose: (done) => {
      const { clients } = app.websocketServer;
      for (const client of clients) client.close(GOING_AWAY, 'Server is shutting down');
      setTimeout(() => {
        for (const client of clients) client.terminate();
      }, CLOSE_TIMEOUT_MS).unref();
      app.websocketServer.close(() => done());
    },
  });

  // Inside a plugin, so that the websocket plugin is ready when the route is added.
  await app.register(async (scope) => {
    // Before the upgrade: closing an open socket takes as long as the client wants.
    const preValidation = async () => {
      if (app.websocketServer.clients.size >= maxSockets) {
        throw new UnavailableError('The limit of open sockets is reached');
      }
    };
    scope.get('/ws', { websocket: true, preValidation }, (socket, request) => {
      const { log } = request;
      socket.on('error', (error) => log.warn(error, 'Socket error'));

      const send = (message: ServerMessage) => {
        if (socket.readyState !== WebSocket.OPEN) return;
        if (socket.bufferedAmount > MAX_UNSENT_BYTES) {
          log.warn('Dropping a socket that does not keep up');
          // A close frame would wait behind everything unsent.
          socket.terminate();
          return;
        }
        const { data, error } = outgoingSchema.safeParse(message);
        if (data) socket.send(JSON.stringify(data));
        else log.error(error, `Did not send an invalid ${message.type} message`);
      };

      const stream = streamQuotes.open({
        onSnapshot: (quotes) => send({ type: 'snapshot', quotes: [...quotes] }),
        onTicks: (ticks) => send({ type: 'tick', ticks: [...ticks] }),
      });

      // Every socket hears about every page: the event is tiny and apps ignore pages they lack.
      const stopPageEvents = pageEvents?.subscribe(({ slug, version }) =>
        send({ type: 'layout.updated', slug, version }),
      );

      socket.on('message', (frame, isBinary) => {
        const message = isBinary ? null : parseClientMessage(String(frame));
        switch (message?.type) {
          case 'subscribe': {
            const { unknown } = stream.subscribe(message.symbols);
            if (unknown.length) {
              send({
                type: 'error',
                code: 'unknown_symbol',
                message: `Unknown: ${unknown.join(', ')}`,
                symbols: unknown,
              });
            }
            break;
          }
          case 'unsubscribe':
            stream.unsubscribe(message.symbols);
            break;
          case 'ping':
            send({ type: 'pong', time: message.time });
            break;
          default:
            send({ type: 'error', code: 'invalid_message', message: 'Message not understood' });
        }
      });

      let alive = true;
      const heartbeat = setInterval(() => {
        if (!alive) return socket.terminate();
        alive = false;
        socket.ping();
      }, HEARTBEAT_MS);
      socket.on('pong', () => {
        alive = true;
      });

      socket.on('close', () => {
        clearInterval(heartbeat);
        stopPageEvents?.();
        stream.close();
      });
    });
  });
}
