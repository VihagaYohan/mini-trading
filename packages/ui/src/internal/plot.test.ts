import { describe, expect, it } from 'vitest';
import { areaPath, linePath, nearest, plot } from './plot';

describe('plot', () => {
  it('puts high prices at the top and times where they belong', () => {
    const points = plot([10, 20, 15], [0, 10, 100]);
    expect(points.map(({ x }) => x)).toEqual([0, 0.1, 1]);
    const [low, high, middle] = points.map(({ y }) => y);
    expect(high).toBeLessThan(middle!);
    expect(middle).toBeCloseTo(0.5);
    expect(low).toBeLessThan(1);
    expect(high).toBeGreaterThan(0);
  });

  it('has equal distances without times', () => {
    expect(plot([1, 2, 3]).map(({ x }) => x)).toEqual([0, 0.5, 1]);
  });

  it('draws a price that does not move in the middle', () => {
    expect(plot([5, 5])).toEqual([
      { x: 0, y: 0.5 },
      { x: 1, y: 0.5 },
    ]);
  });

  it('puts a single price at the end, and takes none', () => {
    expect(plot([5], [100])).toEqual([{ x: 1, y: 0.5 }]);
    expect(plot([])).toEqual([]);
  });
});

it('makes a line, and an area that is closed along the bottom', () => {
  const points = [
    { x: 0, y: 0.5 },
    { x: 1, y: 0 },
  ];
  expect(linePath(points, 200, 100)).toBe('M0 50L200 0');
  expect(areaPath(points, 200, 100)).toBe('M0 50L200 0L200 100L0 100Z');
  expect(areaPath([], 200, 100)).toBe('');
});

it('finds the nearest point by time, not by index', () => {
  const points = plot([1, 2, 3], [0, 10, 100]);
  expect([-1, 0.04, 0.06, 0.5, 0.6, 2].map((x) => nearest(points, x))).toEqual([0, 0, 1, 1, 2, 2]);
});
