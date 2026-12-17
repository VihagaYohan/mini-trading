import { createContext, useContext } from 'react';
import { fontWeights, textStyles, type TextVariant } from '../../theme/typography';
import type { TextProps, TextTone } from './Text.types';

// Whole class names, so that Tailwind finds them.
const VARIANT: Record<TextVariant, string> = {
  display: 'ui:text-display',
  titleLg: 'ui:text-title-lg',
  titleMd: 'ui:text-title-md',
  bodyLg: 'ui:text-body-lg',
  bodyMd: 'ui:text-body-md',
  label: 'ui:text-label',
  caption: 'ui:text-caption',
  price: 'ui:text-mono-price',
};
const FONT = { display: 'ui:font-display', body: 'ui:font-body' };
const TONE: Record<TextTone, string> = {
  primary: 'ui:text-text-primary',
  secondary: 'ui:text-text-secondary',
  muted: 'ui:text-text-muted',
  inverse: 'ui:text-text-inverse',
  brand: 'ui:text-brand-primary',
  onBrand: 'ui:text-brand-on-primary',
  up: 'ui:text-price-up',
  down: 'ui:text-price-down',
  neutral: 'ui:text-price-neutral',
  success: 'ui:text-status-success',
  warning: 'ui:text-status-warning',
  danger: 'ui:text-status-danger',
  info: 'ui:text-status-info',
};
const ALIGN = { start: 'ui:text-start', center: 'ui:text-center', end: 'ui:text-end' };
const LINES = {
  1: 'ui:line-clamp-1 ui:break-all',
  2: 'ui:line-clamp-2 ui:break-words',
  3: 'ui:line-clamp-3 ui:break-words',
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
  // A heading inside a line of text is not valid HTML.
  const Element = heading && !nested ? (`h${heading}` as const) : 'span';

  const className = [
    name && VARIANT[name],
    text && FONT[text.font],
    text?.numeric && 'ui:tabular-nums',
    color && TONE[color],
    !nested && ['ui:m-0', ALIGN[align], lines ? LINES[lines] : 'ui:block'].join(' '),
    accessibilityLabel && 'ui:relative',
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
            <span className="ui:sr-only">{accessibilityLabel}</span>
          </>
        ) : (
          content
        )}
      </InsideText>
    </Element>
  );
}
