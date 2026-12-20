import type { PageContent, Section } from '@mini/contracts';
import { defaultMessages, greetingKeyFor } from '@mini/core/i18n';
import {
  Button,
  HeroBanner,
  IconButton,
  KeyStats,
  MarketSummaryCard,
  PageHeader,
  PromoCard,
  PriceChart,
  StockRow,
  StockHeader,
  Switch,
  ThemeProvider,
  Text,
} from '@sarwa/ui';
import { useState } from 'react';
import { describeAction, sampleStocksFor, widgetLabel } from '../model';

const devices = {
  phone: { width: 390, size: 'compact', icon: 'smartphone' },
  tablet: { width: 768, size: 'medium', icon: 'tablet' },
  desktop: { width: 1440, size: 'expanded', icon: 'monitor' },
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
          {Object.entries(devices).map(([name, { icon }]) => (
            <IconButton
              key={name}
              icon={icon}
              accessibilityLabel={`${name} preview`}
              pressed={device === name}
              onPress={() => setDevice(name as Device)}
            />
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
          <IconButton
            icon={theme === 'light' ? 'sun' : 'moon'}
            accessibilityLabel="Toggle preview theme"
            pressed={theme === 'dark'}
            onPress={() => setTheme((value) => (value === 'light' ? 'dark' : 'light'))}
          />
          <Text variant="label">{locale === 'ar' ? 'مسجل الدخول' : 'Signed in'}</Text>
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
            <PageHeader
              title={
                page.kind === 'home'
                  ? defaultMessages[locale][greetingKeyFor(new Date().getHours())]!
                  : page.title[locale]
              }
              mark={page.kind === 'home'}
            />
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
                    role="group"
                    tabIndex={0}
                    aria-label={`${widgetLabel(section.widget)} section${section.id === selectedId ? ', selected' : ''}`}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        onSelect(section.id);
                      }
                    }}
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
        <p className="cms-editor-preview-caption">
          <Text variant="caption">
            {width} px · {locale === 'ar' ? 'بيانات محاكاة' : 'Simulated data'}
          </Text>
        </p>
        <p className="cms-editor-preview-caption" role="status" aria-live="polite">
          <Text variant="caption">{action}</Text>
        </p>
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
    // The apps' own widgets, so the preview shows what the apps show.
    case 'heroBanner': {
      const image = section.props.image;
      return (
        <HeroBanner
          title={heading}
          body={body}
          image={image && { url: image.url, alt: image.alt[locale] }}
          action={
            cta && section.actions.onCtaPress
              ? { label: cta, onPress: () => onAction('onCtaPress') }
              : undefined
          }
          headingLevel={2}
        />
      );
    }
    case 'promoCard': {
      const image = section.props.image;
      const base = {
        title: heading,
        body,
        image: image && { url: image.url, alt: image.alt[locale] },
        tone: section.props.tone,
      };
      return section.actions.onPress ? (
        <PromoCard {...base} onPress={() => onAction('onPress')} ctaLabel={cta} />
      ) : (
        <PromoCard
          {...base}
          action={
            cta && section.actions.onCtaPress
              ? { label: cta, onPress: () => onAction('onCtaPress') }
              : undefined
          }
        />
      );
    }
    case 'sectionHeader':
      return (
        <div className="cms-preview-heading">
          <Text variant="titleMd" heading={3}>
            {heading}
          </Text>
          {cta && (
            <Button label={cta} variant="ghost" size="sm" onPress={() => onAction('onCtaPress')} />
          )}
        </div>
      );
    case 'richText':
      return (
        <div className="cms-preview-rich-text">
          <Text variant="bodyMd">{section.props.markdown[locale]}</Text>
        </div>
      );
    case 'divider':
      return <hr />;
    case 'spacer':
      return <div className={`cms-preview-spacer--${section.props.size}`} />;
    case 'marketSummary':
      return (
        <MarketSummaryCard
          title={heading}
          subtitle={locale === 'ar' ? 'Mini 500 · مؤشر محاكاة' : 'Mini 500 · Simulated index'}
          valueText="5,842.47"
          direction="up"
          changeText="+0.81%"
          changeLabel={locale === 'ar' ? 'ارتفاع 0.81% اليوم' : 'Up 0.81% today'}
          prices={prices}
        />
      );
    case 'stockCarousel':
    case 'marketMovers':
    case 'watchlistSummary':
      return (
        <div className="cms-preview-stock-list">
          <div className="cms-preview-heading">
            <Text variant="titleMd" heading={3}>
              {heading}
            </Text>
            <Text variant="caption" tone="muted">
              {locale === 'ar'
                ? 'عرض الكل'
                : section.widget === 'marketMovers'
                  ? 'All stocks'
                  : 'See all'}
            </Text>
          </div>
          {!stockData.length ? (
            <div className="cms-preview-widget-error" role="status">
              <Text variant="bodyMd" tone="danger">
                {locale === 'ar' ? 'لا توجد بيانات محاكاة' : 'No simulated data'}
              </Text>
            </div>
          ) : (
            <div className="cms-preview-stock-grid" data-columns={columns ?? 1}>
              {stockData.map((item) => (
                <StockRow
                  key={item.symbol}
                  symbol={item.symbol}
                  name={item.name}
                  price={item.price}
                  priceText={`$${item.price.toFixed(2)}`}
                  direction={item.change > 0 ? 'up' : 'down'}
                  changeText={`${item.change > 0 ? '+' : ''}${item.change.toFixed(2)}%`}
                  accessibilityLabel={`${item.symbol}, ${item.name}, $${item.price.toFixed(2)}, ${item.change > 0 ? 'up' : 'down'} ${Math.abs(item.change).toFixed(2)}%`}
                  onPress={() => onAction('onItemPress', item.symbol)}
                  star={
                    section.widget === 'watchlistSummary'
                      ? {
                          saved: item.saved,
                          accessibilityLabel: `${item.symbol} watchlist`,
                          onToggle: () => onAction('onItemPress', item.symbol),
                        }
                      : undefined
                  }
                />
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
        <Unavailable locale={locale} />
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
        <Unavailable locale={locale} />
      );
    case 'priceChart':
      return stock ? (
        <PriceChart
          points={prices.map((price, index) => ({
            time: Date.UTC(2026, 11, 17, 9, index),
            price: stock.price + (price - prices[0]!) / 10,
          }))}
          accessibilityLabel={`${stock.symbol} ${locale === 'ar' ? 'مخطط محاكاة' : 'simulated chart'}`}
          formatPrice={(price) => `$${price.toFixed(2)}`}
          formatTime={(time) => new Date(time).toISOString().slice(11, 16)}
          texts={{
            loading: locale === 'ar' ? 'جار التحميل' : 'Loading',
            errorTitle: locale === 'ar' ? 'المخطط غير متاح' : 'Chart unavailable',
            retry: locale === 'ar' ? 'إعادة المحاولة' : 'Retry',
            emptyTitle: locale === 'ar' ? 'لا توجد بيانات' : 'No data',
          }}
          onRetry={() => undefined}
        />
      ) : (
        <Unavailable locale={locale} />
      );
  }
}

function Unavailable({ locale }: { locale: Locale }) {
  return (
    <div className="cms-preview-widget-error" role="status">
      <Text variant="bodyMd" tone="danger">
        {locale === 'ar'
          ? 'الأداة غير متاحة · لا توجد بيانات محاكاة'
          : 'Widget unavailable · No simulated data'}
      </Text>
    </div>
  );
}
