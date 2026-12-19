import { cn } from '../../internal/shadcn';
import { Stack } from '../../primitives/Stack';
import { Text } from '../../primitives/Text';
import type { RichTextProps } from './RichText.types';

/** CMS prose: paragraphs, bold and links. Links keep their address for "open in new tab". */
export function RichText({ blocks, onLinkPress, testID }: RichTextProps) {
  return (
    <Stack gap={12} testID={testID}>
      {blocks.map((spans, paragraph) => (
        <Text key={paragraph} variant="bodyMd" tone="secondary">
          {spans.map((span, index) =>
            span.type === 'link' ? (
              <a
                key={index}
                href={span.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(event) => {
                  event.preventDefault();
                  onLinkPress(span.url);
                }}
                className={cn(
                  'ui:rounded-sm ui:text-brand-primary ui:underline ui:underline-offset-2 ui:focus-visible:outline-2 ui:focus-visible:outline-offset-2 ui:focus-visible:outline-border-focus',
                  span.bold && 'ui:font-semibold',
                )}
              >
                {span.text}
              </a>
            ) : span.bold ? (
              <strong key={index} className="ui:font-semibold ui:text-text-primary">
                {span.text}
              </strong>
            ) : (
              <span key={index}>{span.text}</span>
            ),
          )}
        </Text>
      ))}
    </Stack>
  );
}
