import { ROUTE_SYMBOL, type PageContent, type Section, type WidgetName } from '@mini/contracts';
import { widgetLabels } from './widget-registry';

export function defaultSection(widget: WidgetName, kind: PageContent['kind']): Section {
  const [en, ar] = widgetLabels()[widget];
  const base = { id: crypto.randomUUID(), version: 1 as const, actions: {} };
  const title = { en, ar };
  const symbol = kind === 'stockDetail' ? ROUTE_SYMBOL : 'AAPL';
  switch (widget) {
    case 'heroBanner':
      return { ...base, widget, props: { title }, data: null };
    case 'promoCard':
      return { ...base, widget, props: { title, tone: 'neutral' }, data: null };
    case 'richText':
      return {
        ...base,
        widget,
        props: { markdown: { en: 'Add content here.', ar: 'أضف المحتوى هنا.' } },
        data: null,
      };
    case 'sectionHeader':
      return { ...base, widget, props: { title }, data: null };
    case 'divider':
      return { ...base, widget, props: {}, data: null };
    case 'spacer':
      return { ...base, widget, props: { size: 'md' }, data: null };
    case 'stockCarousel':
      return {
        ...base,
        widget,
        props: { title },
        data: { source: 'featuredStocks', params: { symbols: ['AAPL', 'MSFT', 'NVDA'] } },
      };
    case 'marketMovers':
      return {
        ...base,
        widget,
        props: { title },
        data: { source: 'topMovers', params: { limit: 5 } },
      };
    case 'watchlistSummary':
      return {
        ...base,
        widget,
        props: { title },
        data: { source: 'watchlist', params: { limit: 5 } },
      };
    case 'marketSummary':
      return { ...base, widget, props: { title }, data: { source: 'marketSummary', params: {} } };
    case 'stockHeader':
      return { ...base, widget, props: {}, data: { source: 'stockQuote', params: { symbol } } };
    case 'keyStats':
      return {
        ...base,
        widget,
        props: { title },
        data: { source: 'stockQuote', params: { symbol } },
      };
    case 'priceChart':
      return {
        ...base,
        widget,
        props: {},
        data: { source: 'stockHistory', params: { symbol, range: '1D' } },
      };
  }
}
