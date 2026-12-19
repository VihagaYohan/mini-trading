import type { RichTextBlock } from '@mini/contracts';
import type { ComponentType, ReactNode } from 'react';

import type { PriceDirection } from '../market/presentation';

/*
 * The props each binding gives its view. `@sarwa/ui` components fit them structurally, so core
 * never imports the UI library and the app cannot pass a view that does not fit.
 */

interface Pressable {
  label: string;
  onPress: () => void;
}

export interface SectionErrorProps {
  title: string;
  body?: string;
  retryLabel: string;
  onRetry: () => void;
  retrying?: boolean;
}

export interface SectionEmptyProps {
  title: string;
  body?: string;
  icon?: 'star' | 'info';
}

interface Header {
  title: string;
  action?: Pressable;
}

export interface StockRowViewProps {
  symbol: string;
  name: string;
  logoUrl?: string | null;
  price: number;
  priceText: string;
  direction: PriceDirection;
  changeText: string;
  sparkline?: readonly number[];
  star?: { saved: boolean; onToggle: () => void; accessibilityLabel: string; disabled?: boolean };
  accessibilityLabel: string;
  onPress: () => void;
  stale?: boolean;
  testID?: string;
}

export type StockCardViewProps = Omit<StockRowViewProps, 'name' | 'logoUrl' | 'sparkline' | 'star'>;

interface StockGroup {
  header?: Header;
  accessibilityLabel: string;
  symbols: readonly string[];
  renderItem: (symbol: string) => ReactNode;
  loading?: boolean;
  loadingLabel: string;
  error?: SectionErrorProps;
  empty?: SectionEmptyProps;
  testID?: string;
}

export interface PageWidgetViews {
  HeroBanner: ComponentType<{
    title: string;
    body?: string;
    image?: { url: string; alt: string };
    action?: Pressable;
    headingLevel?: 1 | 2;
    testID?: string;
  }>;
  PromoCard: ComponentType<
    {
      title: string;
      body?: string;
      image?: { url: string; alt: string };
      tone?: 'neutral' | 'brand' | 'accent';
      testID?: string;
    } & ({ onPress: () => void; ctaLabel?: string } | { action?: Pressable })
  >;
  RichText: ComponentType<{
    blocks: readonly RichTextBlock[];
    onLinkPress: (url: string) => void;
    testID?: string;
  }>;
  SectionHeader: ComponentType<Header & { testID?: string }>;
  Divider: ComponentType<{ testID?: string }>;
  Spacer: ComponentType<{ size?: 'sm' | 'md' | 'lg'; testID?: string }>;
  StockList: ComponentType<StockGroup>;
  StockCards: ComponentType<StockGroup & { columns?: 1 | 2 | 3 | 4 }>;
  MarketMovers: ComponentType<{
    header?: Header;
    tabs: readonly { value: 'gainers' | 'losers'; label: string }[];
    tabsLabel: string;
    direction: 'gainers' | 'losers';
    onDirectionChange: (direction: 'gainers' | 'losers') => void;
    list: Omit<StockGroup, 'header' | 'testID'>;
    testID?: string;
  }>;
  MarketSummaryCard: ComponentType<
    MarketSummaryViewProps &
      (
        | { onPress: () => void; accessibilityLabel: string }
        | { onPress?: never; accessibilityLabel?: never }
      )
  >;
  StockRow: ComponentType<StockRowViewProps>;
  StockCard: ComponentType<StockCardViewProps>;
}

export interface MarketSummaryViewProps {
  title: string;
  subtitle: string;
  valueText: string;
  direction: PriceDirection;
  changeText: string;
  changeLabel: string;
  prices: readonly number[];
  loading?: boolean;
  testID?: string;
}
