import { useEffect, useState } from 'react';

/** As in the design. The API sends prices every 500 ms, so it has to be over well before that. */
export const FLASH_DURATION = 120;

/** For a short time after the value changes, says which way it went. */
export function useFlash(value: number | undefined): 'up' | 'down' | undefined {
  const [last, setLast] = useState<{ value?: number; flash?: 'up' | 'down' }>({ value });

  // During the render, so that a price never shows without its flash first.
  if (!Object.is(value, last.value)) {
    // A missing price is no move, and neither is the first one after it.
    const known = Number.isFinite(value) && Number.isFinite(last.value);
    setLast({ value, flash: known ? (value! > last.value! ? 'up' : 'down') : undefined });
  }
  useEffect(() => {
    if (!last.flash) return;
    const timer = setTimeout(() => setLast({ value: last.value }), FLASH_DURATION);
    return () => clearTimeout(timer);
  }, [last]);

  return last.flash;
}
