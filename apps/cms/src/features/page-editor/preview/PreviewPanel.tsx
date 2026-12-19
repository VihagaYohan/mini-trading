import type { PageContent, Section } from '@mini/contracts';
import {
  Avatar,
  Button,
  ChangeBadge,
  KeyStats,
  PriceChart,
  Sparkline,
  StockHeader,
  Switch,
  ThemeProvider,
  WatchlistStar,
} from '@sarwa/ui';
import { Leaf, Monitor, Moon, Smartphone, Sun, Tablet } from 'lucide-react';
import { useState } from 'react';
import { describeAction, sampleStocksFor, widgetLabel } from '../model';

const devices = {
  phone: { width: 390, size: 'compact', icon: Smartphone },
  tablet: { width: 768, size: 'medium', icon: Tablet },
  desktop: { width: 1440, size: 'expanded', icon: Monitor },
} as const;
type Device = keyof typeof devices;
type Locale = 'en' | 'ar';
const prices = [
  5821, 5829, 5826, 5837, 5831, 5835, 5830, 5840, 5836, 5843, 5837, 5844, 5838, 5846, 5842, 5849,
  5847,
];

export function PreviewPanel({
  page,
  selectedId,
  onSelect,
}: {
  page: PageContent;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const [device, setDevice] = useState<Device>('phone');
  const [locale, setLocale] = useState<Locale>('en');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [signedIn, setSignedIn] = useState(true);
  const [action, setAction] = useState('');
  const { width, size } = devices[device];
  return (
    <section className="cms-editor-preview" aria-label="Page preview">
      <div className="cms-editor-preview-toolbar">
        <div className="cms-editor-devices" role="group" aria-label="Preview device">
          {Object.entries(devices).map(([name, { icon: Icon }]) => (
            <button
              type="button"
              key={name}
              aria-label={`${name} preview`}
              aria-pressed={device === name}
              onClick={() => setDevice(name as Device)}
            >
              <Icon size={19} />
            </button>
          ))}
        </div>
        <div className="cms-editor-preview-settings">
          <label className="cms-preview-language">
            <span className="cms-sr-only">Preview language</span>
            <select
              aria-label="Preview language"
              value={locale}
              onChange={(event) => setLocale(event.target.value as Locale)}
            >
              <option value="en">EN</option>
              <option value="ar">AR</option>
            </select>
          </label>
          <button
            type="button"
            className="cms-editor-icon"
            aria-label="Toggle preview theme"
            aria-pressed={theme === 'dark'}
            onClick={() => setTheme((value) => (value === 'light' ? 'dark' : 'light'))}
          >
            {theme === 'light' ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          <span>Signed in</span>
          <Switch accessibilityLabel="Preview signed in" value={signedIn} onChange={setSignedIn} />
        </div>
      </div>
      <div className="cms-editor-preview-stage">
        <ThemeProvider theme={theme} language={locale}>
          <div
            className={`cms-editor-device cms-editor-device--${device}`}
            data-theme={theme}
            data-testid="editor-device"
            dir={locale === 'ar' ? 'rtl' : 'ltr'}
          >
            <div className="cms-preview-greeting">
              <h2>
                {page.kind === 'home'
                  ? locale === 'en'
                    ? 'Good morning'
                    : 'صباح الخير'
                  : page.title[locale]}
              </h2>
              <Leaf size={24} aria-hidden="true" />
            </div>
            <div className="cms-preview-sections">
              {page.sections
                .filter((section) => {
                  const visibility = section.visibility;
                  return (
                    !section.layout?.[size]?.hidden &&
                    !visibility?.flag &&
                    (!visibility?.locales || visibility.locales.includes(locale)) &&
                    (!visibility?.audience ||
                      visibility.audience === (signedIn ? 'signedIn' : 'guests'))
                  );
                })
                .map((section) => (
                  <div
                    key={section.id}
                    className="cms-preview-section"
                    data-selected={section.id === selectedId}
                    data-width={section.layout?.[size]?.width ?? 'full'}
                    onClick={() => onSelect(section.id)}
                  >
                    <PreviewWidget
                      section={section}
                      locale={locale}
                      columns={section.layout?.[size]?.columns}
                      onAction={(event, symbol) =>
                        setAction(
                          describeAction(
                            (section.actions as Record<string, unknown>)[event],
                            symbol,
                          ),
                        )
                      }
                    />
                  </div>
                ))}
            </div>
            {!page.sections.length && (
              <p className="cms-preview-empty">Add a section to start building this page.</p>
            )}
          </div>
        </ThemeProvider>
        <p className="cms-editor-preview-caption">{width} px · Simulated data</p>
        {action && (
          <p className="cms-editor-preview-caption" role="status">
            {action}
          </p>
        )}
      </div>
    </section>
  );
}

function PreviewWidget({
  section,
  locale,
  columns,
  onAction,
}: {
  section: Section;
  locale: Locale;
  columns?: number;
  onAction: (event: string, symbol?: string) => void;
}) {
  const props = section.props;
  const title = 'title' in props ? props.title?.[locale] : undefined;
  const body = 'body' in props ? props.body?.[locale] : undefined;
  const cta = 'ctaLabel' in props ? props.ctaLabel?.[locale] : undefined;
  const heading = title ?? widgetLabel(section.widget);
  const stockData = section.data ? sampleStocksFor(section.data) : [];
  const stock = stockData[0];
  switch (section.widget) {
    case 'heroBanner':
    case 'promoCard': {
      const brand = section.widget === 'heroBanner' || section.props.tone === 'brand';
      const image = section.props.image;
      return (
        <div className={`cms-preview-banner${brand ? ' cms-preview-banner--brand' : ''}`}>
          {image?.url.startsWith('https://') && (
            <img src={image.url} alt={image.alt[locale]} referrerPolicy="no-referrer" />
          )}
          <h3>{heading}</h3>
          {body && <p>{body}</p>}
          {cta && (
            <button
              type="button"
              className="cms-preview-cta"
              onClick={() => onAction('onCtaPress')}
            >
              {cta}
            </button>
          )}
        </div>
      );
    }
    case 'sectionHeader':
      return (
        <div className="cms-preview-heading">
          <h3>{heading}</h3>
          {cta && (
            <Button label={cta} variant="ghost" size="sm" onPress={() => onAction('onCtaPress')} />
          )}
        </div>
      );
    case 'richText':
      return <p className="cms-preview-rich-text">{section.props.markdown[locale]}</p>;
    case 'divider':
      return <hr />;
    case 'spacer':
      return <div className={`cms-preview-spacer--${section.props.size}`} />;
    case 'marketSummary':
      return (
        <div className="cms-preview-market">
          <div className="cms-preview-heading">
            <h3>{heading}</h3>
            <span>Mini 500</span>
          </div>
          <div className="cms-preview-market-card">
            <div>
              <strong dir="ltr">5,842.47</strong>
              <ChangeBadge direction="up" text="+0.81%" />
            </div>
            <Sparkline prices={prices} direction="up" size="lg" />
          </div>
        </div>
      );
    case 'stockCarousel':
    case 'marketMovers':
    case 'watchlistSummary':
      return (
        <div className="cms-preview-stock-list">
          <div className="cms-preview-heading">
            <h3>{heading}</h3>
            <span>
              {locale === 'ar'
                ? 'عرض الكل'
                : section.widget === 'marketMovers'
                  ? 'All stocks'
                  : 'See all'}
            </span>
          </div>
          {!stockData.length ? (
            <div className="cms-preview-widget-error" role="status">
              {locale === 'ar' ? 'لا توجد بيانات محاكاة' : 'No simulated data'}
            </div>
          ) : (
            <div className="cms-preview-stock-grid" data-columns={columns ?? 1}>
              {stockData.map((item) => (
                <div className="cms-preview-stock" key={item.symbol}>
                  {section.widget !== 'marketMovers' && <Avatar name={item.symbol} />}
                  <button
                    type="button"
                    className="cms-preview-stock-symbol"
                    onClick={() => onAction('onItemPress', item.symbol)}
                  >
                    {item.symbol}
                  </button>
                  <button
                    type="button"
                    className="cms-preview-stock-price"
                    onClick={() => onAction('onPricePress', item.symbol)}
                    dir="ltr"
                  >{`$${item.price.toFixed(2)}`}</button>
                  <ChangeBadge
                    direction={item.change > 0 ? 'up' : 'down'}
                    text={`${item.change > 0 ? '+' : ''}${item.change.toFixed(2)}%`}
                  />
                  {section.widget === 'watchlistSummary' && (
                    <WatchlistStar
                      saved={item.saved}
                      accessibilityLabel={`${item.symbol} watchlist`}
                      onToggle={() => onAction('onItemPress', item.symbol)}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      );
    case 'stockHeader':
      return stock ? (
        <StockHeader
          symbol={stock.symbol}
          name={stock.name}
          exchange="NASDAQ"
          price={stock.price}
          priceText={`$${stock.price.toFixed(2)}`}
          direction={stock.change > 0 ? 'up' : 'down'}
          changeText={`${stock.change}%`}
          periodLabel={locale === 'ar' ? 'اليوم' : 'Today'}
        />
      ) : (
        <Unavailable />
      );
    case 'keyStats':
      return stock ? (
        <KeyStats
          items={[
            { label: locale === 'ar' ? 'السعر' : 'Price', value: `$${stock.price.toFixed(2)}` },
            { label: locale === 'ar' ? 'التغير' : 'Change', value: `${stock.change}%` },
          ]}
        />
      ) : (
        <Unavailable />
      );
    case 'priceChart':
      return stock ? (
        <PriceChart
          points={prices.map((price, index) => ({
            time: Date.UTC(2026, 11, 17, 9, index),
            price: stock.price + (price - prices[0]!) / 10,
          }))}
          accessibilityLabel={`${stock.symbol} simulated chart`}
          formatPrice={(price) => `$${price.toFixed(2)}`}
          formatTime={(time) => new Date(time).toISOString().slice(11, 16)}
          texts={{
            loading: 'Loading',
            errorTitle: 'Chart unavailable',
            retry: 'Retry',
            emptyTitle: 'No data',
          }}
          onRetry={() => undefined}
        />
      ) : (
        <Unavailable />
      );
  }
}

function Unavailable() {
  return (
    <div className="cms-preview-widget-error" role="status">
      Widget unavailable · No simulated data
    </div>
  );
}
