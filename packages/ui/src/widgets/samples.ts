// Data for stories and tests. Not exported.
const MINUTE = 60_000;
const START = Date.UTC(2026, 11, 17, 9, 30);

/** A price that wanders, the same on every run. */
export const samplePoints = Array.from({ length: 73 }, (_, index) => ({
  time: START + index * 5 * MINUTE,
  price: 187 + Math.sin(index / 6) + Math.sin(index / 2.3) / 2 + index / 40,
}));
export const samplePrices = samplePoints.filter((_, i) => i % 3 === 0).map(({ price }) => price);

export const formatPrice = (price: number) => `$${price.toFixed(2)}`;
export const formatTime = (time: number) => new Date(time).toISOString().slice(11, 16);
