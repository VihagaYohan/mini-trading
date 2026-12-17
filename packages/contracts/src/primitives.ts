import { z } from 'zod';

export const symbolSchema = z
  .string()
  .regex(/^[A-Z][A-Z0-9.-]{0,9}$/, 'Expected an upper-case ticker such as AAPL or BRK.B');

export const slugSchema = z
  .string()
  .max(64)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Expected a URL-safe slug such as investing-basics');

/**
 * The only links and images we accept, so `javascript:` and plain http cannot get in. Usernames
 * (`https://good.com@evil.com`), backslashes and spaces are refused because parsers disagree
 * about which host they lead to, which would defeat a domain allowlist.
 */
export const httpsUrlSchema = z
  .url({ protocol: /^https$/ })
  .regex(/^https:\/\/[^\s\\/?#@]+(?:[/?#][^\s\\]*)?$/i, 'Expected a plain https URL');

/** US dollars. Prices are simulated and only displayed, so a number is precise enough. */
export const priceSchema = z.number().positive();

/** Milliseconds since 1970, UTC. */
export const timeSchema = z.int().nonnegative();

export const LOCALES = ['en', 'ar'] as const;
export const localeSchema = z.enum(LOCALES);
export type Locale = z.infer<typeof localeSchema>;
