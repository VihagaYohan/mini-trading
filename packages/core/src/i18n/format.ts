import type { Locale } from '@mini/contracts';

/** `nu-latn`: Western digits in Arabic too, on every device. */
const INTL_TAGS: Record<Locale, string> = { en: 'en-US', ar: 'ar-AE-u-nu-latn' };

/** Shown when there is no number to show, such as a change from a missing previous close. */
export const NO_VALUE = '—';
/** Same width as `+`, so a price does not shift when its sign flips. */
const MINUS = '−';

/** Prices and percentages look the same in both languages. Creating a formatter is slow: reuse. */
const twoDecimals = new Intl.NumberFormat(INTL_TAGS.en, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const whole = {
  en: new Intl.NumberFormat(INTL_TAGS.en, { maximumFractionDigits: 0 }),
  ar: new Intl.NumberFormat(INTL_TAGS.ar, { maximumFractionDigits: 0 }),
};
const compact = {
  en: new Intl.NumberFormat(INTL_TAGS.en, { notation: 'compact', maximumFractionDigits: 1 }),
  ar: new Intl.NumberFormat(INTL_TAGS.ar, { notation: 'compact', maximumFractionDigits: 1 }),
};

const ZERO = twoDecimals.format(0);

/** No sign for a change that rounds to zero. */
function signOf(value: number): string {
  if (twoDecimals.format(Math.abs(value)) === ZERO) return '';
  return value > 0 ? '+' : MINUS;
}

const ifFinite = (value: number, format: (value: number) => string) =>
  Number.isFinite(value) ? format(value) : NO_VALUE;

/** `$1,189.20` */
export const formatPrice = (usd: number): string =>
  ifFinite(usd, (value) => `$${twoDecimals.format(value)}`);

/** Index points, no currency, like prices in both languages: `5842.47` → `5,842.47` */
export const formatPoints = (points: number): string =>
  ifFinite(points, (value) => twoDecimals.format(value));

/** `+46.95`, `−3.52` */
export const formatPointsChange = (points: number): string =>
  ifFinite(points, (value) => `${signOf(value)}${twoDecimals.format(Math.abs(value))}`);

/** `+$2.24`, `−$3.52` */
export const formatPriceChange = (usd: number): string =>
  ifFinite(usd, (value) => `${signOf(value)}$${twoDecimals.format(Math.abs(value))}`);

/** A ratio without its sign, for sentences that say "up" or "down": `0.012` → `1.20%` */
export const formatPercent = (ratio: number): string =>
  ifFinite(ratio * 100, (value) => `${twoDecimals.format(Math.abs(value))}%`);

/** `0.012` → `+1.20%`, `-0.0026` → `−0.26%` */
export const formatPercentChange = (ratio: number): string =>
  ifFinite(ratio * 100, (value) => `${signOf(value)}${twoDecimals.format(Math.abs(value))}%`);

/** `1,234,567` */
export const formatNumber = (value: number, locale: Locale): string =>
  ifFinite(value, (number) => whole[locale].format(number));

/** `52.4M`, `52.4 مليون` */
export const formatCompactNumber = (value: number, locale: Locale): string =>
  ifFinite(value, (number) => compact[locale].format(number));
