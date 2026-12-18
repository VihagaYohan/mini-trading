import { describe, expect, it } from 'vitest';
import { createMemoryAnalytics } from '../src/analytics';

describe('memory analytics', () => {
  it('records typed events and turns screens into screen_viewed events', () => {
    const analytics = createMemoryAnalytics();

    analytics.screen('markets');
    analytics.track('stock_viewed', { symbol: 'AAPL' });
    analytics.track('watchlist_toggled', { symbol: 'AAPL', added: true });

    expect(analytics.events()).toEqual([
      { name: 'screen_viewed', props: { screen: 'markets' } },
      { name: 'stock_viewed', props: { symbol: 'AAPL' } },
      { name: 'watchlist_toggled', props: { symbol: 'AAPL', added: true } },
    ]);
    analytics.clear();
    expect(analytics.events()).toEqual([]);
  });
});
