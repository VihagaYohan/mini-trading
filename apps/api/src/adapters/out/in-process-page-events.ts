import type {
  PageEvents,
  PageEventSource,
  PagePublished,
} from '../../application/ports/page-events';

/**
 * Fans page events out to the sockets of this process. With more than one API instance, an
 * app connected to another instance misses the event; it still catches up when its socket
 * reconnects or the app returns to the foreground (ADR 0018). Postgres LISTEN/NOTIFY is the
 * next step when the API scales out.
 */
export class InProcessPageEvents implements PageEvents, PageEventSource {
  private readonly listeners = new Set<(event: PagePublished) => void>();

  constructor(private readonly onListenerError: (error: unknown) => void = () => {}) {}

  published(event: PagePublished): void {
    for (const listener of [...this.listeners]) {
      try {
        listener(event);
      } catch (error) {
        // One broken socket must not keep the others, or the publish itself, from finishing.
        this.onListenerError(error);
      }
    }
  }

  subscribe(listener: (event: PagePublished) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
