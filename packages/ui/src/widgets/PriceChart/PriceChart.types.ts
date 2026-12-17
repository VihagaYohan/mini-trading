export interface ChartPoint {
  /** Milliseconds since 1970, like `Candle.time`. */
  time: number;
  price: number;
}

export interface PriceChartProps {
  /** Oldest first. For a live chart, the app adds the latest price at the end. */
  points: readonly ChartPoint[];
  /** Default: `ready`. Without points, `ready` shows that there is no data. */
  state?: 'ready' | 'loading' | 'error';
  /** The last point moves with the market. */
  live?: boolean;
  /** Translated summary: "1 day: up 1.20%, from $186.96 to $189.20". */
  accessibilityLabel: string;
  formatPrice: (price: number) => string;
  /** For one point: "Dec 17, 13:40". */
  formatTime: (time: number) => string;
  /** For the line below the chart: "13:40" or "Dec". Default: no such line. */
  formatAxis?: (time: number) => string;
  /** Translated. */
  texts: {
    loading: string;
    errorTitle: string;
    errorBody?: string;
    retry: string;
    emptyTitle: string;
    emptyBody?: string;
  };
  onRetry: () => void;
  /** With the line of times. The same in every state, so nothing jumps. Default: 224. */
  height?: number;
  testID?: string;
}

export interface ChartCanvasProps extends Pick<
  PriceChartProps,
  'points' | 'live' | 'accessibilityLabel' | 'formatPrice' | 'formatTime' | 'formatAxis' | 'testID'
> {
  height: number;
}

export const AXIS_HEIGHT = 24;
export const GRID_LINES = [0, 1 / 3, 2 / 3, 1] as const;
export const LINE_WIDTH = 2.5;

/** Keeps the parts of a date in order next to a price (Unicode isolate, direction of its content). */
export const isolate = (text: string) => `\u2068${text}\u2069`;

/** Five times with equal distances. */
export function axisTimes(points: readonly ChartPoint[]): number[] {
  const start = points[0]?.time;
  const end = points.at(-1)?.time;
  if (start === undefined || end === undefined || start === end) return [];
  return [0, 1, 2, 3, 4].map((step) => start + ((end - start) * step) / 4);
}
