import type { ReactNode } from 'react';
import type { TextVariant, TextWeight } from '../../theme/typography';

export type { TextVariant, TextWeight };

export type TextTone =
  | 'primary'
  | 'secondary'
  | 'muted'
  | 'inverse'
  | 'brand'
  | 'onBrand'
  | 'up'
  | 'down'
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

export interface TextProps {
  /** Translated text. A Text inside a Text continues the line and keeps its style. */
  children?: ReactNode;
  /** Default: `bodyMd`. `display` and `price` are for numbers. */
  variant?: TextVariant;
  /** Default: `primary`. `up` and `down` also need a sign or an arrow, never colour alone. */
  tone?: TextTone;
  /** Default: the weight of the variant. */
  weight?: TextWeight;
  /** Default: `start`. */
  align?: 'start' | 'center' | 'end';
  /** Cuts the text after this many lines. */
  lines?: 1 | 2 | 3;
  /** A heading for screen readers. Not for a nested Text. The level is used on the web only. */
  heading?: 1 | 2 | 3 | 4;
  /** Keeps the order of prices and tickers inside Arabic. On for `display` and `price`. */
  ltr?: boolean;
  /** Read aloud instead of the text. Not for a nested Text: native ignores it there. */
  accessibilityLabel?: string;
  id?: string;
  testID?: string;
}
