import type { Locale } from '@mini/contracts';

export type Direction = 'ltr' | 'rtl';

export const isRTL = (locale: Locale): boolean => locale === 'ar';
export const directionOf = (locale: Locale): Direction => (isRTL(locale) ? 'rtl' : 'ltr');
