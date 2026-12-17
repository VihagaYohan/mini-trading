import {
  errorResponseSchema,
  historyRequestSchema,
  historyResponseSchema,
  stockDetailResponseSchema,
  stockListResponseSchema,
  symbolSchema,
  type ErrorResponse,
  type HistoryRequest,
} from '@mini/contracts';
import type { QueryFunctionContext } from '@tanstack/react-query';

type Signal = QueryFunctionContext['signal'];
/** Adapter resolves paths against the configured API origin. */
export type MarketGet = (
  path: string,
  signal?: Signal,
) => Promise<{ status: number; text(): Promise<string> }>;

export class MarketError extends Error {
  constructor(
    readonly kind: 'network' | 'http' | 'invalid_response',
    readonly status?: number,
    readonly detail?: ErrorResponse['error'],
  ) {
    super(detail?.code ?? kind);
  }
}

export function createMarketClient(get: MarketGet) {
  async function request<T>(
    path: string,
    schema: { safeParse(value: unknown): { data?: T } },
    signal?: Signal,
  ): Promise<T> {
    let status: number;
    let body: string;
    try {
      const response = await get(path, signal);
      status = response.status;
      body = await response.text();
    } catch (error) {
      if (signal?.aborted) throw error;
      throw new MarketError('network');
    }
    let value: unknown;
    try {
      value = JSON.parse(body);
    } catch {
      // Preserve the HTTP status even for non-JSON gateway errors.
    }
    if (status < 200 || status >= 300)
      throw new MarketError('http', status, errorResponseSchema.safeParse(value).data?.error);
    const { data } = schema.safeParse(value);
    if (data === undefined) throw new MarketError('invalid_response', status);
    return data;
  }
  return {
    async list(signal?: Signal) {
      const result = await request('/stocks', stockListResponseSchema, signal);
      if (result.items.some(({ stock, quote }) => stock.symbol !== quote.symbol))
        throw new MarketError('invalid_response');
      return result;
    },
    async detail(symbol: string, signal?: Signal) {
      const result = await request(
        '/stocks/' + symbolSchema.parse(symbol),
        stockDetailResponseSchema,
        signal,
      );
      if (result.stock.symbol !== symbol || result.quote.symbol !== symbol)
        throw new MarketError('invalid_response');
      return result;
    },
    async history(input: HistoryRequest, signal?: Signal) {
      const { symbol, range } = historyRequestSchema.parse(input);
      const result = await request(
        `/stocks/${symbol}/candles?range=${range}`,
        historyResponseSchema,
        signal,
      );
      if (result.symbol !== symbol || result.range !== range)
        throw new MarketError('invalid_response');
      return result;
    },
  };
}
export type MarketClient = ReturnType<typeof createMarketClient>;
