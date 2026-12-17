import { useMemo, useState } from 'react';
import { nearest, plot } from '../../internal/plot';
import { isolate, type ChartCanvasProps } from './PriceChart.types';

type Options = Pick<ChartCanvasProps, 'points' | 'formatPrice' | 'formatTime'>;

/** What both charts share: the drawing as numbers, and the point that a person looks at. */
export function useChart({ points, formatPrice, formatTime }: Options) {
  // The time and not the index: new points come in while someone looks at an old one.
  const [time, setTime] = useState<number | null>(null);
  const drawing = useMemo(
    () =>
      plot(
        points.map((point) => point.price),
        points.map((point) => point.time),
      ),
    [points],
  );

  const last = points.length - 1;
  const index = time === null ? -1 : points.findIndex((point) => point.time === time);
  const active = index < 0 ? null : index;
  const current = active ?? last;
  const select = (next: number) => setTime(points[Math.max(0, Math.min(last, next))]?.time ?? null);

  return {
    drawing,
    last,
    /** Index of the chosen point, if any. */
    active,
    /** The chosen point, or else the latest. */
    current,
    price: formatPrice(points[current]!.price),
    time: isolate(formatTime(points[current]!.time)),
    select,
    /** `x` from 0 to 1. */
    selectAt: (x: number) => select(nearest(drawing, x)),
    /** The first step starts from the latest point. */
    step: (by: number) => select(current + by),
    clear: () => setTime(null),
  };
}
