import { Text as NativeText } from 'react-native';
import { Stack } from '../../primitives/Stack';
import { Text } from '../../primitives/Text';
import { fontWeights } from '../../theme/typography';
import { useTheme } from '../../theme/ThemeProvider.native';
import type { RichTextProps } from './RichText.types';

/**
 * CMS prose: paragraphs, bold and links. A link is a nested text, so it wraps with the line;
 * screen readers list it under the paragraph's links.
 */
export function RichText({ blocks, onLinkPress, testID }: RichTextProps) {
  const { theme } = useTheme();
  const bold = {
    fontWeight: String(fontWeights.semibold) as '600',
    color: theme.color.textPrimary,
  };
  return (
    <Stack gap={12} testID={testID}>
      {blocks.map((spans, paragraph) => (
        <Text key={paragraph} variant="bodyMd" tone="secondary">
          {spans.map((span, index) =>
            span.type === 'link' ? (
              <NativeText
                key={index}
                accessibilityRole="link"
                onPress={() => onLinkPress(span.url)}
                suppressHighlighting={false}
                style={[
                  span.bold && bold,
                  { color: theme.color.brandPrimary, textDecorationLine: 'underline' },
                ]}
              >
                {span.text}
              </NativeText>
            ) : (
              <NativeText key={index} style={span.bold ? bold : undefined}>
                {span.text}
              </NativeText>
            ),
          )}
        </Text>
      ))}
    </Stack>
  );
}
