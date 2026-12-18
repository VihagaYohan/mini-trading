import { createContext, useContext } from 'react';
import { fontWeights, textStyles, type TextVariant } from '../../theme/typography';
import { toneClasses } from '../../theme/tones';
import type { TextProps } from './Text.types';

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
  priceLg: 'ui:text-title-md',
  priceXl: 'ui:text-title-lg',
};
const FONT = { display: 'ui:font-display', body: 'ui:font-body' };
const ALIGN = { start: 'ui:text-start', center: 'ui:text-center', end: 'ui:text-end' };
// English that is cut off on an Arabic page must lose its end, not its beginning. So the content sets
// the direction of the line, and the page still sets the side where it starts.
const CUT_ALIGN = {
  start: 'ui:[unicode-bidi:plaintext] ui:text-left ui:[&:dir(rtl)]:text-right',
  center: 'ui:[unicode-bidi:plaintext] ui:text-center',
  end: 'ui:[unicode-bidi:plaintext] ui:text-right ui:[&:dir(rtl)]:text-left',
};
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
    color && toneClasses[color],
    !nested &&
      ['ui:m-0', lines ? `${CUT_ALIGN[align]} ${LINES[lines]}` : `${ALIGN[align]} ui:block`].join(
        ' ',
      ),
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
