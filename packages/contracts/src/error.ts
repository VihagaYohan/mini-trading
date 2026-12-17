import { z } from 'zod';

export const ERROR_CODES = [
  'validation_failed',
  'unauthenticated',
  'forbidden',
  'not_found',
  'conflict',
  'rate_limited',
  'internal',
] as const;

/** Body of every non-2xx REST response. Apps translate `code`; `message` is for developers. */
export const errorResponseSchema = z.object({
  error: z.object({
    /** A code added after this app was built reads as `internal`. */
    code: z.enum(ERROR_CODES).catch('internal'),
    message: z.string(),
    requestId: z.string().optional(),
    /** Which input fields were wrong, for `validation_failed`. */
    issues: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
  }),
});
export type ErrorResponse = z.infer<typeof errorResponseSchema>;
export type ErrorCode = ErrorResponse['error']['code'];
