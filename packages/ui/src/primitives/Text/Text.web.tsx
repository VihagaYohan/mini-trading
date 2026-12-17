import { createContext, useContext } from 'react';
import { fontWeights, textStyles, type TextVariant } from '../../theme/typography';
import type { TextProps, TextTone } from './Text.types';

// Whole class names, so that Tailwind finds them.
const VARIANT: Record<TextVariant, string> = {
  display: 'text-display',
  titleLg: 'text-title-lg',
  titleMd: 'text-title-md',
  bodyLg: 'text-body-lg',
  bodyMd: 'text-body-md',
  label: 'text-label',
  caption: 'text-caption',
  price: 'text-mono-price',
};
const FONT = { display: 'font-display', body: 'font-body' };
const TONE: Record<TextTone, string> = {
  primary: 'text-text-primary',
  secondary: 'text-text-secondary',
  muted: 'text-text-muted',
  inverse: 'text-text-inverse',
  brand: 'text-brand-primary',
  onBrand: 'text-brand-on-primary',
  up: 'text-price-up',
  down: 'text-price-down',
  neutral: 'text-price-neutral',
  success: 'text-status-success',
  warning: 'text-status-warning',
  danger: 'text-status-danger',
  info: 'text-status-info',
};
const ALIGN = { start: 'text-start', center: 'text-center', end: 'text-end' };
const LINES = {
  1: 'line-clamp-1 break-all',
  2: 'line-clamp-2 break-words',
  3: 'line-clamp-3 break-words',
};

const InsideText = createContext(false);

export function Text({
  children,
  variant,
  tone,
  weight,
  align = 'start',
  lines,
  heading,
  ltr,
  accessibilityLabel,
  id,
  testID,
}: TextProps) {
  const nested = useContext(InsideText);
  const name = variant ?? (nested ? undefined : 'bodyMd');
  const text = name && textStyles[name];
  const color = tone ?? (nested ? undefined : 'primary');
  const fontWeight = weight ?? text?.weight;
  const Element = heading ? (`h${heading}` as const) : 'span';

  const className = [
    name && VARIANT[name],
    text && FONT[text.font],
    text?.numeric && 'tabular-nums',
    color && TONE[color],
    !nested && ['m-0', ALIGN[align], lines ? LINES[lines] : 'block'].join(' '),
    accessibilityLabel && 'relative',
  ]
    .filter(Boolean)
    .join(' ');

  // The element keeps the direction of the page, so "start" stays the start of the page.
  const content = (ltr ?? text?.numeric) ? <bdi dir="ltr">{children}</bdi> : children;

  return (
    <Element
      id={id}
      data-testid={testID}
      className={className}
      style={{
        fontWeight: fontWeight && fontWeights[fontWeight],
        lineHeight: text?.lineHeight,
      }}
    >
      <InsideText value={true}>
        {accessibilityLabel ? (
          // A label on a plain span is not allowed, and most screen readers ignore it.
          <>
            <span aria-hidden="true">{content}</span>
            <span className="sr-only">{accessibilityLabel}</span>
          </>
        ) : (
          content
        )}
      </InsideText>
    </Element>
  );
}
