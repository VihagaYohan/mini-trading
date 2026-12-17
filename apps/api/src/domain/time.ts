export const SECOND = 1_000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** A trading day is a UTC day, numbered from 1 January 1970. The market never closes. */
export const dayOf = (time: number): number => Math.floor(time / DAY);
export const startOfDay = (day: number): number => day * DAY;
