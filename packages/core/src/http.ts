import { errorResponseSchema, type ErrorResponse } from '@mini/contracts';

export type HttpResponse = { status: number; text(): Promise<string> };

/**
 * - `network`: no answer. Trying again can work.
 * - `http`: the API said no. See `status` and `detail`.
 * - `invalid_response`: the answer breaks the contract.
 * - `signed_out`: there is no session, so show the sign-in page.
 * - `account_changed`: another tab signed in as somebody else. Load the page data again.
 */
export type ApiErrorKind =
  'network' | 'http' | 'invalid_response' | 'signed_out' | 'account_changed';

export class ApiError extends Error {
  constructor(
    readonly kind: ApiErrorKind,
    readonly status?: number,
    readonly detail?: ErrorResponse['error'],
  ) {
    super(detail?.code ?? kind);
  }
}

export async function requestJson<T>(
  send: () => Promise<HttpResponse>,
  schema: { safeParse(value: unknown): { data?: T } },
  /** An AbortSignal. Core has no DOM types, and what its global type contains depends on the app. */
  signal?: object,
): Promise<T> {
  let status: number;
  let body: string;
  try {
    const response = await send();
    status = response.status;
    body = await response.text();
  } catch (error) {
    // `send` may go through the auth client, whose errors are already precise.
    const { aborted } = (signal ?? {}) as { aborted?: boolean };
    if (aborted || error instanceof ApiError) throw error;
    throw new ApiError('network');
  }
  let value: unknown;
  try {
    value = JSON.parse(body);
  } catch {
    // Preserve the HTTP status even for non-JSON gateway errors.
  }
  if (status < 200 || status >= 300)
    throw new ApiError('http', status, errorResponseSchema.safeParse(value).data?.error);
  const { data } = schema.safeParse(value);
  if (data === undefined) throw new ApiError('invalid_response', status);
  return data;
}
