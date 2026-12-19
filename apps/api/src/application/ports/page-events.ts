/** A page went live: published, or rolled back to an older version (which is a new version). */
export interface PagePublished {
  slug: string;
  version: number;
}

/** Told by the use case once the store has committed. Must not throw. */
export interface PageEvents {
  published(event: PagePublished): void;
}

/** Read side, for the socket adapter that tells open apps to fetch the page again. */
export interface PageEventSource {
  subscribe(listener: (event: PagePublished) => void): () => void;
}
