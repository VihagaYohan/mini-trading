import { buildPath } from '@mini/contracts';
import { resolvePageAction } from '@mini/core/page';

export function describeAction(raw: unknown, symbol = 'AAPL'): string {
  const action = resolvePageAction(raw, symbol);
  if (!action) return 'Configure a valid action first.';
  switch (action.type) {
    case 'navigate':
      return `Opens ${buildPath(action.route)} in the trading app.`;
    case 'openStock':
      return `Opens /markets/${action.symbol} in the trading app.`;
    case 'toggleWatchlist':
      return `Toggles ${action.symbol} in the watchlist.`;
    case 'openUrl':
      return `Opens ${action.url} in the browser.`;
  }
}
