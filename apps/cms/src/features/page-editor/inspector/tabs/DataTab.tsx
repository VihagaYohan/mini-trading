import { type DataSource, type Section } from '@mini/contracts';
import { Input, Text } from '@sarwa/ui';
import { sampleStocksFor } from '../../model';
import { Field } from '../fields/Field';
import type { SectionEditorProps } from './types';

export const sourceDefaults: Record<DataSource['source'], DataSource> = {
  topMovers: { source: 'topMovers', params: { limit: 5, direction: 'gainers' } },
  featuredStocks: { source: 'featuredStocks', params: { symbols: ['AAPL', 'MSFT'] } },
  watchlist: { source: 'watchlist', params: { limit: 5 } },
  marketSummary: { source: 'marketSummary', params: {} },
  stockQuote: { source: 'stockQuote', params: { symbol: 'AAPL' } },
  stockHistory: { source: 'stockHistory', params: { symbol: 'AAPL', range: '1D' } },
};
export function Data({ section, onChange }: SectionEditorProps) {
  const data = section.data;
  if (!data)
    return <Text tone="muted">Static content. This widget does not request network data.</Text>;
  const sources =
    section.widget === 'stockCarousel'
      ? (['topMovers', 'featuredStocks', 'watchlist'] as const)
      : [data.source];
  const setData = (next: DataSource) => onChange({ ...section, data: next } as Section);
  const setParam = (key: string, value: unknown) =>
    setData({ ...data, params: { ...data.params, [key]: value } } as DataSource);
  return (
    <>
      <Field
        label="Data source"
        value={data.source}
        onChange={(source) => setData(sourceDefaults[source as DataSource['source']])}
      >
        {sources.map((source) => (
          <option key={source}>{source}</option>
        ))}
      </Field>
      <div className="cms-localized-fields">
        {data.source === 'topMovers' && (
          <Field
            label="Direction"
            value={data.params.direction ?? 'all'}
            onChange={(value) => setParam('direction', value === 'all' ? undefined : value)}
          >
            <option value="all">All</option>
            <option value="gainers">Gainers</option>
            <option value="losers">Losers</option>
          </Field>
        )}
        {'limit' in data.params && (
          <Input
            label="Limit"
            type="number"
            value={String(data.params.limit)}
            onChange={(value) => setParam('limit', Number(value))}
            ltr
          />
        )}
      </div>
      {data.source === 'featuredStocks' && (
        <Input
          label="Symbols"
          value={data.params.symbols.join(',')}
          onChange={(value) =>
            setParam(
              'symbols',
              value
                .toUpperCase()
                .split(',')
                .map((symbol) => symbol.trim()),
            )
          }
          hint="Comma-separated symbols"
          ltr
        />
      )}
      {'symbol' in data.params && (
        <Input
          label="Symbol"
          value={data.params.symbol}
          onChange={(value) => setParam('symbol', value)}
          ltr
          hint="Use $route.symbol on stock detail pages"
        />
      )}
      {data.source === 'stockHistory' && (
        <Field
          label="Range"
          value={data.params.range}
          onChange={(value) => setParam('range', value)}
        >
          {['1D', '1W', '1M', '1Y', '5Y'].map((range) => (
            <option key={range}>{range}</option>
          ))}
        </Field>
      )}
      <hr />
      <Text variant="titleMd" heading={3}>
        Sample response
      </Text>
      {data.source === 'marketSummary' ? (
        <Text>Mini 500 · 5,842.47 · +0.81%</Text>
      ) : sampleStocksFor(data).length ? (
        sampleStocksFor(data).map((stock) => (
          <Text
            key={stock.symbol}
            variant="caption"
            ltr
          >{`${stock.symbol}    $${stock.price.toFixed(2)}    ${stock.change > 0 ? '+' : ''}${stock.change.toFixed(2)}%`}</Text>
        ))
      ) : (
        <Text tone="muted">No simulated data for this selection.</Text>
      )}
    </>
  );
}
