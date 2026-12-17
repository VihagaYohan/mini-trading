/** From 0 to 1: `x` from the start to the end of the time, `y` from the top to the bottom. */
export interface PlotPoint {
  x: number;
  y: number;
}

/** Keeps the line and its round ends inside of the drawing. */
const MARGIN = 0.04;

/** Places prices on a drawing. Without times, they have equal distances. */
export function plot(prices: readonly number[], times?: readonly number[]): PlotPoint[] {
  // Not Math.min(...prices): too many arguments for long lists.
  const low = prices.reduce((a, b) => Math.min(a, b), Infinity);
  const high = prices.reduce((a, b) => Math.max(a, b), -Infinity);
  const start = times?.[0] ?? 0;
  const end = times?.at(-1) ?? prices.length - 1;
  return prices.map((price, index) => ({
    // One point is the latest price, so it sits at the end.
    x: end === start ? 1 : ((times?.[index] ?? index) - start) / (end - start),
    // A price that does not move is a line in the middle.
    y: high === low ? 0.5 : MARGIN + ((high - price) / (high - low)) * (1 - 2 * MARGIN),
  }));
}

const round = (value: number) => Math.round(value * 100) / 100;

export const linePath = (points: readonly PlotPoint[], width: number, height: number) =>
  points
    .map(({ x, y }, index) => `${index ? 'L' : 'M'}${round(x * width)} ${round(y * height)}`)
    .join('');

/** The line, closed along the bottom. */
export const areaPath = (points: readonly PlotPoint[], width: number, height: number) => {
  const [first, last] = [points[0], points.at(-1)];
  if (!first || !last) return '';
  const line = linePath(points, width, height);
  return `${line}L${round(last.x * width)} ${height}L${round(first.x * width)} ${height}Z`;
};

/** Index of the point closest to `x`. */
export function nearest(points: readonly PlotPoint[], x: number): number {
  let best = 0;
  points.forEach((point, index) => {
    if (Math.abs(point.x - x) < Math.abs(points[best]!.x - x)) best = index;
  });
  return best;
}
