import { type Candle, RANGES, type Range } from '../domain/candle';
import { StockNotFoundError } from './errors';
import type { CandleHistory } from './ports/candle-history';
import type { Clock } from './ports/clock';
import type { StockCatalog } from './ports/stock-catalog';

export class GetCandles {
  constructor(
    private readonly catalog: StockCatalog,
    private readonly history: CandleHistory,
    private readonly clock: Clock,
  ) {}

  async execute(symbol: string, range: Range): Promise<Candle[]> {
    if (!(await this.catalog.find(symbol))) throw new StockNotFoundError(symbol);
    const { span, interval } = RANGES[range];
    const to = this.clock.now();
    return this.history.candles({ symbol, from: to - span, to, interval });
  }
}
