import { useMemo, useState } from 'react';
import { nearest, plot } from '../../internal/plot';
import { isolate, type ChartCanvasProps, type ChartPoint } from './PriceChart.types';

type Options = Pick<ChartCanvasProps, 'points' | 'formatPrice' | 'formatTime'>;

/** What both charts share: the drawing as numbers, and the point that a person looks at. */
export function useChart({ points, formatPrice, formatTime }: Options) {
  const last = points.length - 1;
  // A time and not an index: new points come in while someone looks at an old one. `latest` moves
  // along with the live price, which may replace the last point at every tick.
  const [selected, setSelected] = useState<number | 'latest' | null>(null);
  // What screen readers get. It does not follow the live price, or they would read every tick.
  const [spoken, setSpoken] = useState<ChartPoint>(points[last]!);
  const [start, setStart] = useState(points[0]!.time);

  const drawing = useMemo(
    () =>
      plot(
        points.map((point) => point.price),
        points.map((point) => point.time),
      ),
    [points],
  );
  const indexOf = (time: number) => points.findIndex((point) => point.time === time);

  const index = selected === 'latest' ? last : selected === null ? -1 : indexOf(selected);
  const active = index < 0 ? null : index;
  if (start !== points[0]!.time) {
    // Another range, or a window that moves on. An older point that is still there stays.
    setStart(points[0]!.time);
    setSpoken(points[active ?? last]!);
  }
  const spokenIndex = indexOf(spoken.time);

  const select = (next: number) => {
    const point = points[Math.max(0, Math.min(last, next))]!;
    setSelected(next >= last ? 'latest' : point.time);
    setSpoken(point);
  };
  const format = (point: ChartPoint) => ({
    price: formatPrice(point.price),
    time: isolate(formatTime(point.time)),
  });
  const words = format(spoken);

  return {
    drawing,
    last,
    /** Index of the chosen point, if any. */
    active,
    /** Texts of the chosen point. */
    tooltip: active === null ? null : format(points[active]!),
    /** For screen readers: the chosen point, or the latest when they arrived. */
    spoken: { index: spokenIndex < 0 ? last : spokenIndex, text: `${words.price}, ${words.time}` },
    select,
    /** `x` from 0 to 1. */
    selectAt: (x: number) => select(nearest(drawing, x)),
    /** The first step starts from the latest point. */
    step: (by: number) => select((active ?? last) + by),
    /** Back to the latest point. */
    clear: () => {
      setSelected(null);
      setSpoken(points[last]!);
    },
  };
}
