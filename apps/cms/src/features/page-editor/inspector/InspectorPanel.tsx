import {
  ROUTE_PATHS,
  widgetSchemas,
  type DataSource,
  type Section,
  type LocalizedText,
  type Layout,
  type Visibility,
  type PageSummary,
} from '@mini/contracts';
import { Button, Input, Switch, Text } from '@sarwa/ui';
import { useState, type ReactNode } from 'react';
import { describeAction, sampleStocksFor, widgetIcon, widgetLabel } from '../model';

export function Field({
  label,
  value,
  onChange,
  children,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <label className="cms-editor-field">
      {label}
      <select value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled}>
        {children}
      </select>
    </label>
  );
}

function LocalizedField({
  label,
  value,
  onChange,
  optional,
  multiline = false,
}: {
  label: string;
  value?: LocalizedText;
  onChange: (value: LocalizedText | undefined) => void;
  optional?: boolean;
  multiline?: boolean;
}) {
  const text = value ?? { en: '', ar: '' };
  const change = (locale: 'en' | 'ar', next: string) => {
    const updated = { ...text, [locale]: next };
    onChange(optional && !updated.en && !updated.ar ? undefined : updated);
  };
  return (
    <div className={`cms-localized-fields${multiline ? ' cms-localized-fields--stacked' : ''}`}>
      {(['en', 'ar'] as const).map((locale) => (
        <label className="cms-editor-field" key={locale}>
          {label === 'Title'
            ? locale === 'en'
              ? 'English'
              : 'العربية'
            : `${label} · ${locale === 'en' ? 'English' : 'العربية'}`}
          {multiline && label === 'Markdown' ? (
            <textarea
              rows={4}
              dir={locale === 'ar' ? 'rtl' : 'ltr'}
              lang={locale}
              value={text[locale]}
              onChange={(event) => change(locale, event.target.value)}
            />
          ) : (
            <input
              dir={locale === 'ar' ? 'rtl' : 'ltr'}
              lang={locale}
              value={text[locale]}
              onChange={(event) => change(locale, event.target.value)}
            />
          )}
        </label>
      ))}
    </div>
  );
}

const tabs = ['Content', 'Data', 'Actions', 'Layout', 'Visibility'] as const;

export function InspectorPanel({
  section,
  onChange,
  pages,
  issues,
}: {
  section: Section | null;
  onChange: (section: Section) => void;
  pages: readonly PageSummary[];
  issues: readonly string[];
}) {
  const [tab, setTab] = useState<(typeof tabs)[number]>('Content');
  if (!section)
    return (
      <aside className="cms-editor-inspector">
        <Text variant="titleMd" heading={2}>
          Inspector
        </Text>
        <Text tone="muted">Select a section to edit its configuration.</Text>
      </aside>
    );
  const Icon = widgetIcon(section.widget);
  return (
    <aside className="cms-editor-inspector" aria-label="Section inspector">
      <div className="cms-editor-panel-title">
        <Icon size={20} aria-hidden="true" />
        <Text variant="titleMd" heading={2}>
          {widgetLabel(section.widget)}
        </Text>
      </div>
      <div
        className="cms-editor-tabs"
        role="tablist"
        aria-label="Section settings"
        onKeyDown={(event) => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          const index = tabs.indexOf(tab);
          const next =
            event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? tabs.length - 1
                : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
          const target = tabs[next]!;
          setTab(target);
          document.getElementById(`cms-tab-${target}`)?.focus();
        }}
      >
        {tabs.map((item) => (
          <button
            type="button"
            role="tab"
            id={`cms-tab-${item}`}
            aria-controls="cms-inspector-panel"
            aria-selected={item === tab}
            tabIndex={item === tab ? 0 : -1}
            key={item}
            onClick={() => setTab(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <div
        className="cms-inspector-fields"
        role="tabpanel"
        id="cms-inspector-panel"
        aria-labelledby={`cms-tab-${tab}`}
      >
        {tab === 'Content' && <Content section={section} onChange={onChange} />}
        {tab === 'Data' && <Data section={section} onChange={onChange} />}
        {tab === 'Actions' && (
          <Actions key={section.id} section={section} onChange={onChange} pages={pages} />
        )}
        {tab === 'Layout' && <LayoutFields section={section} onChange={onChange} />}
        {tab === 'Visibility' && <VisibilityFields section={section} onChange={onChange} />}
        {issues.length > 0 && (
          <div className="cms-editor-validation" role="alert">
            {issues.map((issue) => (
              <p key={issue}>{issue}</p>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}

type SectionEditorProps = { section: Section; onChange: (section: Section) => void };

function Content({ section, onChange }: SectionEditorProps) {
  const fields = widgetSchemas[section.widget][1].shape.props.shape;
  const props = section.props as Record<string, unknown>;
  const set = (key: string, value: unknown) =>
    onChange({ ...section, props: { ...props, [key]: value } } as Section);
  const image = 'image' in section.props ? section.props.image : undefined;
  return (
    <>
      {(['title', 'ctaLabel', 'body', 'markdown'] as const)
        .filter((key) => key in fields)
        .map((key) => (
          <LocalizedField
            key={key}
            label={
              {
                title: 'Title',
                ctaLabel: 'Button label',
                body: 'Description',
                markdown: 'Markdown',
              }[key]
            }
            value={props[key] as LocalizedText | undefined}
            onChange={(value) => set(key, value)}
            optional={
              key !== 'markdown' &&
              (key !== 'title' ||
                [
                  'stockCarousel',
                  'marketMovers',
                  'watchlistSummary',
                  'marketSummary',
                  'keyStats',
                ].includes(section.widget))
            }
            multiline={key === 'body' || key === 'markdown'}
          />
        ))}
      {section.widget === 'heroBanner' && (
        <>
          <hr />
          <Field label="Background" value="forest" onChange={() => undefined} disabled>
            <option value="forest">Forest green</option>
          </Field>
        </>
      )}
      {section.widget === 'promoCard' && (
        <Field
          label="Background"
          value={section.props.tone}
          onChange={(value) => set('tone', value)}
        >
          <option value="neutral">Neutral</option>
          <option value="brand">Forest green</option>
          <option value="accent">Accent</option>
        </Field>
      )}
      {'image' in fields && (
        <>
          <div className="cms-editor-switch-row">
            <span>Show image</span>
            <Switch
              accessibilityLabel="Show image"
              value={Boolean(image)}
              onChange={(enabled) =>
                set('image', enabled ? { url: '', alt: { en: '', ar: '' } } : undefined)
              }
            />
          </div>
          {image && (
            <>
              <Input
                label="Image URL"
                value={image.url}
                onChange={(url) => set('image', { ...image, url })}
                ltr
              />
              <LocalizedField
                label="Image description"
                value={image.alt}
                onChange={(alt) => set('image', { ...image, alt })}
              />
            </>
          )}
          <hr />
          <Text variant="caption" tone="muted">
            The banner inherits the current language and theme from the app.
          </Text>
        </>
      )}
      {section.widget === 'spacer' && (
        <Field label="Size" value={section.props.size} onChange={(value) => set('size', value)}>
          <option value="sm">Small</option>
          <option value="md">Medium</option>
          <option value="lg">Large</option>
        </Field>
      )}
      {Object.keys(fields).length === 0 && (
        <Text tone="muted">This widget has no content fields.</Text>
      )}
    </>
  );
}

const sourceDefaults: Record<DataSource['source'], DataSource> = {
  topMovers: { source: 'topMovers', params: { limit: 5, direction: 'gainers' } },
  featuredStocks: { source: 'featuredStocks', params: { symbols: ['AAPL', 'MSFT'] } },
  watchlist: { source: 'watchlist', params: { limit: 5 } },
  marketSummary: { source: 'marketSummary', params: {} },
  stockQuote: { source: 'stockQuote', params: { symbol: 'AAPL' } },
  stockHistory: { source: 'stockHistory', params: { symbol: 'AAPL', range: '1D' } },
};

function Data({ section, onChange }: SectionEditorProps) {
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

function Actions({
  section,
  onChange,
  pages,
}: SectionEditorProps & { pages: readonly PageSummary[] }) {
  const events = Object.keys(widgetSchemas[section.widget][1].shape.actions.shape);
  const [selected, setSelected] = useState(events[0] ?? '');
  const [tested, setTested] = useState(false);
  const actions = section.actions as Record<
    string,
    | {
        type: string;
        route?: { name: string; params?: Record<string, string> };
        symbol?: string;
        url?: string;
      }
    | undefined
  >;
  const action = actions[selected];
  const itemEvent = selected === 'onItemPress' || selected === 'onPricePress';
  const symbol = itemEvent ? '$item.symbol' : 'AAPL';
  const set = (next: unknown) => {
    setTested(false);
    onChange({ ...section, actions: { ...actions, [selected]: next } } as Section);
  };
  if (!events.length) return <Text tone="muted">This widget does not expose actions.</Text>;
  return (
    <>
      <Field
        label="Event"
        value={selected}
        onChange={(value) => {
          setSelected(value);
          setTested(false);
        }}
      >
        {events.map((event) => (
          <option key={event}>{event}</option>
        ))}
      </Field>
      <Field
        label="Action"
        value={action?.type ?? ''}
        onChange={(type) =>
          set(
            type === ''
              ? undefined
              : type === 'navigate'
                ? { type, route: { name: 'markets' } }
                : type === 'openUrl'
                  ? { type, url: '' }
                  : { type, symbol },
          )
        }
      >
        <option value="">None</option>
        <option value="navigate">Navigate to route</option>
        <option value="openStock">Open stock</option>
        <option value="toggleWatchlist">Toggle watchlist</option>
        <option value="openUrl">Open URL</option>
      </Field>
      {action?.type === 'navigate' && (
        <>
          <Field
            label="Route"
            value={action.route?.name ?? 'markets'}
            onChange={(name) =>
              set({
                type: 'navigate',
                route:
                  name === 'stock'
                    ? { name, params: { symbol } }
                    : name === 'page'
                      ? {
                          name,
                          params: {
                            slug: pages.find((page) => page.kind === 'custom')?.slug ?? '',
                          },
                        }
                      : { name },
              })
            }
          >
            {Object.entries(ROUTE_PATHS).map(([name, path]) => (
              <option key={name} value={name}>
                {path}
              </option>
            ))}
          </Field>
          {action.route?.name === 'stock' && (
            <Input
              label="Symbol"
              value={action.route.params?.symbol ?? ''}
              onChange={(value) =>
                set({ ...action, route: { name: 'stock', params: { symbol: value } } })
              }
              ltr
              hint={itemEvent ? 'Use $item.symbol for the tapped stock.' : undefined}
            />
          )}
          {action.route?.name === 'page' && (
            <Field
              label="Page"
              value={action.route.params?.slug ?? ''}
              onChange={(slug) => set({ ...action, route: { name: 'page', params: { slug } } })}
            >
              <option value="">Choose a page</option>
              {pages
                .filter((page) => page.kind === 'custom')
                .map((page) => (
                  <option key={page.slug} value={page.slug}>
                    {page.title.en}
                  </option>
                ))}
            </Field>
          )}
        </>
      )}
      {(action?.type === 'openStock' || action?.type === 'toggleWatchlist') && (
        <Input
          label="Symbol"
          value={action.symbol ?? ''}
          onChange={(value) => set({ ...action, symbol: value })}
          ltr
          hint={itemEvent ? 'Use $item.symbol for the tapped stock.' : undefined}
        />
      )}
      {action?.type === 'openUrl' && (
        <Input
          label="HTTPS URL"
          value={action.url ?? ''}
          onChange={(url) => set({ ...action, url })}
          ltr
        />
      )}
      {action && (
        <div>
          <Button
            label="Test action"
            variant="secondary"
            size="sm"
            onPress={() => setTested(true)}
          />
        </div>
      )}
      {tested && <p role="status">{describeAction(action)}</p>}
    </>
  );
}

function LayoutFields({ section, onChange }: SectionEditorProps) {
  const layout = section.layout ?? {};
  return (
    <>
      {(['compact', 'medium', 'expanded'] as const).map((size) => {
        const current = layout[size] ?? {};
        const update = (value: NonNullable<Layout[typeof size]>) =>
          onChange({ ...section, layout: { ...layout, [size]: { ...current, ...value } } });
        return (
          <div className="cms-editor-layout-group" key={size}>
            <Text variant="titleMd" heading={3}>
              {size[0]?.toUpperCase() + size.slice(1)}
            </Text>
            <div className="cms-localized-fields">
              <Field
                label={`${size} columns`}
                value={current.columns === undefined ? 'carousel' : String(current.columns)}
                onChange={(value) =>
                  update({ columns: value === 'carousel' ? undefined : Number(value) })
                }
              >
                <option value="carousel">Carousel</option>
                {[1, 2, 3, 4].map((columns) => (
                  <option key={columns} value={columns}>
                    {columns} column{columns > 1 ? 's' : ''}
                  </option>
                ))}
              </Field>
              <Field
                label={`${size} width`}
                value={current.width ?? 'full'}
                onChange={(width) => update({ width: width as 'full' | 'half' | 'third' })}
              >
                <option value="full">Full</option>
                <option value="half">Half</option>
                <option value="third">Third</option>
              </Field>
            </div>
            <div className="cms-editor-switch-row">
              <span>Visible</span>
              <Switch
                accessibilityLabel={`${size} visible`}
                value={!current.hidden}
                onChange={(visible) => update({ hidden: !visible })}
              />
            </div>
          </div>
        );
      })}
    </>
  );
}

function VisibilityFields({ section, onChange }: SectionEditorProps) {
  const visibility = section.visibility ?? {};
  const update = (values: Visibility) =>
    onChange({ ...section, visibility: { ...visibility, ...values } });
  return (
    <>
      <Field
        label="Audience"
        value={visibility.audience ?? 'all'}
        onChange={(value) =>
          update({ audience: value === 'all' ? undefined : (value as Visibility['audience']) })
        }
      >
        <option value="all">Everyone</option>
        <option value="guests">Guests only</option>
        <option value="signedIn">Signed-in users</option>
      </Field>
      <Field
        label="Locale"
        value={visibility.locales?.length === 1 ? visibility.locales[0]! : 'all'}
        onChange={(value) =>
          update({ locales: value === 'all' ? undefined : [value as 'en' | 'ar'] })
        }
      >
        <option value="all">All languages</option>
        <option value="en">English</option>
        <option value="ar">Arabic</option>
      </Field>
      <Input
        label="Feature flag"
        value={visibility.flag ?? ''}
        onChange={(flag) => update({ flag: flag || undefined })}
        placeholder="Optional flag key"
      />
      <Text variant="caption" tone="muted">
        Flagged sections are hidden unless the trading app enables the flag.
      </Text>
    </>
  );
}
