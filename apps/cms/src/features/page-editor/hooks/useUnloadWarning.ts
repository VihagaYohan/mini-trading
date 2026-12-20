import { useEffect } from 'react';

/** Asks the browser to confirm closing or reloading the tab while `active`. */
export function useUnloadWarning(active: boolean) {
  useEffect(() => {
    if (!active) return undefined;
    const prevent = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', prevent);
    return () => window.removeEventListener('beforeunload', prevent);
  }, [active]);
}
