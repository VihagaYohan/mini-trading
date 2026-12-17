import {
  type HistoryResponse,
  type StockDetailResponse,
  type StockListResponse,
  historyRequestSchema,
  historyResponseSchema,
  stockDetailResponseSchema,
  stockListResponseSchema,
} from '@mini/contracts';
import type { FastifyInstance } from 'fastify';
import type { GetCandles } from '../../../application/get-candles';
import type { GetStock } from '../../../application/get-stock';
import type { ListStocks } from '../../../application/list-stocks';
import { parseInput } from './errors';

export interface StockUseCases {
  listStocks: ListStocks;
  getStock: GetStock;
  getCandles: GetCandles;
}

const symbolParams = historyRequestSchema.pick({ symbol: true });

/** Responses are parsed too: a wrong shape fails here as a 500, not later inside an app. */
export function registerStockRoutes(app: FastifyInstance, useCases: StockUseCases): void {
  app.get('/stocks', async (): Promise<StockListResponse> => {
    return stockListResponseSchema.parse({ items: await useCases.listStocks.execute() });
  });

  app.get('/stocks/:symbol', async (request): Promise<StockDetailResponse> => {
    const { symbol } = parseInput(symbolParams, request.params);
    return stockDetailResponseSchema.parse(await useCases.getStock.execute(symbol));
  });

  app.get('/stocks/:symbol/candles', async (request): Promise<HistoryResponse> => {
    const { symbol, range } = parseInput(historyRequestSchema, {
      ...(request.query as object),
      ...(request.params as object),
    });
    const candles = await useCases.getCandles.execute(symbol, range);
    return historyResponseSchema.parse({ symbol, range, candles });
  });
}
