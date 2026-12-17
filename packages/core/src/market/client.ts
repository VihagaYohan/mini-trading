import {
  historyRequestSchema,
  historyResponseSchema,
  stockDetailResponseSchema,
  stockListResponseSchema,
  symbolSchema,
  type HistoryRequest,
} from '@mini/contracts';
import type { QueryFunctionContext } from '@tanstack/react-query';
import { HttpError as MarketError, requestJson, type HttpResponse } from '../http';

export { MarketError };

type Signal = QueryFunctionContext['signal'];
/** Adapter resolves paths against the configured API origin. */
export type MarketGet = (path: string, signal?: Signal) => Promise<HttpResponse>;

export function createMarketClient(get: MarketGet) {
  async function request<T>(
    path: string,
    schema: { safeParse(value: unknown): { data?: T } },
    signal?: Signal,
  ): Promise<T> {
    return requestJson(() => get(path, signal), schema, signal);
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
