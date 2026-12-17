import type { Theme } from '@sarwa/tokens';
import { createContext, useContext, useEffect } from 'react';
import { Text as NativeText, type TextStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider.native';
import { fontWeights, textStyles } from '../../theme/typography';
import type { TextProps, TextTone } from './Text.types';

const TONE: Record<TextTone, keyof Theme['color']> = {
  primary: 'textPrimary',
  secondary: 'textSecondary',
  muted: 'textMuted',
  inverse: 'textInverse',
  brand: 'brandPrimary',
  onBrand: 'brandOnPrimary',
  up: 'priceUp',
  down: 'priceDown',
  neutral: 'priceNeutral',
  success: 'statusSuccess',
  warning: 'statusWarning',
  danger: 'statusDanger',
  info: 'statusInfo',
};

const ARABIC_FONT = { display: 'displayArabic', body: 'bodyArabic' } as const;

// Invisible characters that keep what is between them left to right (Unicode isolates).
const LTR_START = '⁦';
const LTR_END = '⁩';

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
  const { theme, language } = useTheme();
  const nested = useContext(InsideText);
  const name = variant ?? (nested ? undefined : 'bodyMd');
  const text = name && textStyles[name];
  const color = tone ?? (nested ? undefined : 'primary');
  const fontWeight = weight ?? text?.weight;

  const ignored = nested && Boolean(accessibilityLabel || heading);
  useEffect(() => {
    if (__DEV__ && ignored) {
      console.warn('Text: put accessibilityLabel and heading on the outer Text, not a nested one.');
    }
  }, [ignored]);

  const size = text && theme.fontSize[text.size];
  const style: TextStyle = {
    ...(text &&
      size && {
        fontSize: size,
        lineHeight: Math.round(size * text.lineHeight),
        // No fallback list on native: choose the family that has the letters.
        // Numbers look the same in both languages, as on the web.
        fontFamily:
          theme.fontFamily[language === 'ar' && !text.numeric ? ARABIC_FONT[text.font] : text.font],
      }),
    ...(text?.numeric && { fontVariant: ['tabular-nums'] }),
    ...(color && { color: theme.color[TONE[color]] }),
    ...(fontWeight && { fontWeight: fontWeights[fontWeight] }),
    ...(!nested && { textAlign: align }),
  };

  return (
    <NativeText
      id={id}
      testID={testID}
      style={style}
      numberOfLines={lines}
      accessibilityRole={heading ? 'header' : undefined}
      accessibilityLabel={accessibilityLabel}
    >
      <InsideText value={true}>
        {(ltr ?? text?.numeric) ? (
          <>
            {LTR_START}
            {children}
            {LTR_END}
          </>
        ) : (
          children
        )}
      </InsideText>
    </NativeText>
  );
}
