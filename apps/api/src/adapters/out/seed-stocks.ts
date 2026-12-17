import type { PriceModelOptions } from '../../domain/price-model';
import type { Stock } from '../../domain/stock';

export type SeedStock = Stock & Omit<PriceModelOptions, 'seed'>;

const stock = (
  exchange: 'NASDAQ' | 'NYSE',
  symbol: string,
  name: string,
  referencePrice: number,
  volatility: number,
  drift: number,
  averageVolume: number,
): SeedStock => ({
  symbol,
  name,
  exchange,
  logoUrl: null,
  referencePrice,
  volatility,
  drift,
  averageVolume,
});

/**
 * Real companies with made-up prices. Those in the design start at the price shown there; the
 * volatility and volume of each are rough guesses that feel right for the company.
 */
// prettier-ignore
export const SEED_STOCKS: readonly SeedStock[] = [
  stock('NASDAQ', 'AAPL', 'Apple Inc.', 189.20, 0.26, 0.12, 52_400_000),
  stock('NASDAQ', 'MSFT', 'Microsoft Corporation', 415.32, 0.24, 0.12, 21_800_000),
  stock('NASDAQ', 'NVDA', 'NVIDIA Corporation', 135.74, 0.48, 0.20, 214_000_000),
  stock('NASDAQ', 'AMZN', 'Amazon.com, Inc.', 202.10, 0.31, 0.13, 38_600_000),
  stock('NASDAQ', 'GOOG', 'Alphabet Inc.', 181.88, 0.28, 0.12, 19_700_000),
  stock('NASDAQ', 'META', 'Meta Platforms, Inc.', 597.11, 0.34, 0.14, 13_200_000),
  stock('NASDAQ', 'TSLA', 'Tesla, Inc.', 248.50, 0.55, 0.15, 88_300_000),
  stock('NASDAQ', 'NFLX', 'Netflix, Inc.', 821.40, 0.36, 0.14, 3_400_000),
  stock('NASDAQ', 'AMD', 'Advanced Micro Devices, Inc.', 125.21, 0.47, 0.15, 41_500_000),
  stock('NASDAQ', 'INTC', 'Intel Corporation', 24.85, 0.42, 0.03, 58_200_000),
  stock('NASDAQ', 'CSCO', 'Cisco Systems, Inc.', 58.94, 0.20, 0.07, 17_600_000),
  stock('NASDAQ', 'COST', 'Costco Wholesale Corporation', 912.35, 0.20, 0.11, 1_900_000),
  stock('NYSE', 'JPM', 'JPMorgan Chase & Co.', 238.67, 0.22, 0.10, 8_700_000),
  stock('NYSE', 'V', 'Visa Inc.', 309.42, 0.18, 0.10, 6_100_000),
  stock('NYSE', 'DIS', 'The Walt Disney Company', 111.28, 0.27, 0.06, 9_400_000),
  stock('NYSE', 'KO', 'The Coca-Cola Company', 62.75, 0.14, 0.05, 14_300_000),
  stock('NYSE', 'NKE', 'NIKE, Inc.', 77.16, 0.29, 0.04, 11_800_000),
  stock('NYSE', 'WMT', 'Walmart Inc.', 94.53, 0.18, 0.10, 15_200_000),
  stock('NYSE', 'XOM', 'Exxon Mobil Corporation', 108.39, 0.24, 0.06, 14_900_000),
  stock('NYSE', 'BA', 'The Boeing Company', 172.46, 0.36, 0.04, 9_100_000),
];
