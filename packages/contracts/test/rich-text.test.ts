import { describe, expect, it } from 'vitest';
import { parseRichText, richTextSchema } from '../src/rich-text';

describe('parseRichText', () => {
  it('splits paragraphs on blank lines and joins single line breaks', () => {
    expect(parseRichText('First line\nsame paragraph.\n\n  Second.  \n\n\n')).toEqual([
      [{ type: 'text', text: 'First line same paragraph.', bold: false }],
      [{ type: 'text', text: 'Second.', bold: false }],
    ]);
  });

  it('reads bold, links, and links inside bold', () => {
    const markdown =
      'Read **the [guide](https://example.com/g) first**, or [ask](https://example.com/a).';
    expect(richTextSchema.safeParse(markdown).success).toBe(true);
    expect(parseRichText(markdown)).toEqual([
      [
        { type: 'text', text: 'Read ', bold: false },
        { type: 'text', text: 'the ', bold: true },
        { type: 'link', text: 'guide', url: 'https://example.com/g', bold: true },
        { type: 'text', text: ' first', bold: true },
        { type: 'text', text: ', or ', bold: false },
        { type: 'link', text: 'ask', url: 'https://example.com/a', bold: false },
        { type: 'text', text: '.', bold: false },
      ],
    ]);
  });

  it('keeps Arabic and anything unknown as literal text, never as a link', () => {
    expect(parseRichText('سهم *مهم* https://example.com')).toEqual([
      [{ type: 'text', text: 'سهم *مهم* https://example.com', bold: false }],
    ]);
  });

  it('uses the address as the label of an empty link', () => {
    expect(parseRichText('[](https://example.com)')[0]).toEqual([
      { type: 'link', text: 'https://example.com', url: 'https://example.com', bold: false },
    ]);
  });
});
