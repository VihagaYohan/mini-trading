import type { Theme } from '@sarwa/tokens';

export type TextVariant =
  | 'display'
  | 'titleLg'
  | 'titleMd'
  | 'bodyLg'
  | 'bodyMd'
  | 'label'
  | 'caption'
  | 'price'
  | 'priceLg'
  | 'priceXl';

export type TextWeight = 'regular' | 'medium' | 'semibold' | 'bold';

export const fontWeights = { regular: 400, medium: 500, semibold: 600, bold: 700 } as const;

interface TextStyle {
  size: keyof Theme['fontSize'];
  font: 'display' | 'body';
  weight: TextWeight;
  /** Times the font size. Below 1.5, Arabic titles in Amiri lose the dots under their letters. */
  lineHeight: number;
  /** Digits of equal width, always left to right, so a price does not move when it changes. */
  numeric?: true;
}

/**
 * The design has variables for the sizes only. Fonts, weights and line heights come from its text
 * layers (docs/specs/ui-setup.md).
 */
export const textStyles: Record<TextVariant, TextStyle> = {
  display: { size: 'display', font: 'body', weight: 'semibold', lineHeight: 1.25, numeric: true },
  titleLg: { size: 'titleLg', font: 'display', weight: 'medium', lineHeight: 1.5 },
  titleMd: { size: 'titleMd', font: 'display', weight: 'medium', lineHeight: 1.5 },
  bodyLg: { size: 'bodyLg', font: 'body', weight: 'medium', lineHeight: 1.5 },
  bodyMd: { size: 'bodyMd', font: 'body', weight: 'medium', lineHeight: 1.5 },
  label: { size: 'label', font: 'body', weight: 'medium', lineHeight: 1.5 },
  caption: { size: 'caption', font: 'body', weight: 'medium', lineHeight: 1.5 },
  /** A price between the two others, such as above a chart. */
  priceLg: { size: 'titleMd', font: 'body', weight: 'semibold', lineHeight: 1.5, numeric: true },
  /** A large number in a card, such as the index on Home. 36: the design's 32 on the type scale. */
  priceXl: { size: 'titleLg', font: 'body', weight: 'semibold', lineHeight: 1.25, numeric: true },
  price: { size: 'monoPrice', font: 'body', weight: 'semibold', lineHeight: 1.5, numeric: true },
};
