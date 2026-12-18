import type { Action, Locale, Range } from '@mini/contracts';

export interface AnalyticsEventProps {
  screen_viewed: { screen: string };
  stock_viewed: { symbol: string };
  range_changed: { symbol: string; range: Range };
  watchlist_toggled: { symbol: string; added: boolean };
  signed_in: { method: 'google' };
  language_changed: { locale: Locale };
  cms_action_triggered: { action: Action['type'] };
}

export type AnalyticsEventName = keyof AnalyticsEventProps;
export type AnalyticsEvent = {
  [E in AnalyticsEventName]: { name: E; props: AnalyticsEventProps[E] };
}[AnalyticsEventName];

/** Vendor-neutral analytics boundary. Implementations must not add personal data. */
export interface Analytics {
  track<E extends AnalyticsEventName>(event: E, props: AnalyticsEventProps[E]): void;
  screen(name: string): void;
}

export interface MemoryAnalytics extends Analytics {
  events(): readonly AnalyticsEvent[];
  clear(): void;
}

export function createMemoryAnalytics(): MemoryAnalytics {
  const recorded: AnalyticsEvent[] = [];
  return {
    track(event, props) {
      recorded.push({ name: event, props } as AnalyticsEvent);
    },
    screen(screen) {
      recorded.push({ name: 'screen_viewed', props: { screen } });
    },
    events: () => recorded.slice(),
    clear: () => void recorded.splice(0),
  };
}
