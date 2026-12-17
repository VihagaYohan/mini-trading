import { errorResponseSchema, type ErrorResponse } from '@mini/contracts';

export type HttpResponse = { status: number; text(): Promise<string> };

export class HttpError extends Error {
  constructor(
    readonly kind: 'network' | 'http' | 'invalid_response',
    readonly status?: number,
    readonly detail?: ErrorResponse['error'],
  ) {
    super(detail?.code ?? kind);
  }
}

export async function requestJson<T>(
  send: () => Promise<HttpResponse>,
  schema: { safeParse(value: unknown): { data?: T } },
  signal?: { readonly aborted: boolean },
): Promise<T> {
  let status: number;
  let body: string;
  try {
    const response = await send();
    status = response.status;
    body = await response.text();
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new HttpError('network');
  }
  let value: unknown;
  try {
    value = JSON.parse(body);
  } catch {
    // Preserve the HTTP status even for non-JSON gateway errors.
  }
  if (status < 200 || status >= 300)
    throw new HttpError('http', status, errorResponseSchema.safeParse(value).data?.error);
  const { data } = schema.safeParse(value);
  if (data === undefined) throw new HttpError('invalid_response', status);
  return data;
}
