import { z } from 'zod';
import { httpsUrlSchema } from './primitives';

const LINK = /\[[^[\]]*\]\(([^\s()<>[\]]+)\)/g;

/** The targets of every `[label](url)` link. The API checks them against the CMS allowlist. */
export const linksOf = (markdown: string): string[] =>
  [...markdown.matchAll(LINK)].map(([, url]) => url ?? '');

/** Checked on the whole text, because a link label could hide them. */
const FORBIDDEN = [
  { pattern: /<[a-z/!?]/i, message: 'HTML and <…> links are not supported' },
  { pattern: /!\[/, message: 'Images are not supported' },
  { pattern: /\\/, message: 'Backslashes are not supported' },
];

/** What is left once the links we understand are gone must not contain any other way to link. */
const UNSUPPORTED = [
  { pattern: /\]\s*\(/, message: 'Links must look like [label](https://example.com)' },
  { pattern: /\]\s*[:[]/, message: 'Reference links are not supported' },
];

/**
 * Markdown limited to paragraphs, bold and `[label](https://…)` links. Checked here as well as in
 * the renderer, because this text comes from the CMS and ends up in every app. Renderers must not
 * turn bare URLs into links: those are not checked.
 */
export const richTextSchema = z
  .string()
  .regex(/\S/, 'Text is missing')
  .superRefine((markdown, context) => {
    const report = (message: string) => context.addIssue({ code: 'custom', message });
    for (const { pattern, message } of FORBIDDEN) if (pattern.test(markdown)) report(message);
    for (const url of linksOf(markdown)) {
      // Markdown decodes entities, so the renderer would open a different URL than the one checked.
      if (!httpsUrlSchema.safeParse(url).success || /&#?\w+;/.test(url)) {
        report(`Not a plain https link: ${url}`);
      }
    }
    const rest = markdown.replace(LINK, ' ');
    for (const { pattern, message } of UNSUPPORTED) if (pattern.test(rest)) report(message);
  });

export type RichTextSpan =
  | { type: 'text'; text: string; bold: boolean }
  | { type: 'link'; text: string; url: string; bold: boolean };
/** One paragraph: its spans in reading order. */
export type RichTextBlock = readonly RichTextSpan[];

const INLINE = /\*\*([^*]+)\*\*|\[([^[\]]*)\]\(([^\s()<>[\]]+)\)/g;

/** A text span, or none for an empty string. */
function plainSpan(text: string, bold: boolean): RichTextSpan[] {
  return text ? [{ type: 'text', text, bold }] : [];
}

/**
 * The one reading of CMS markdown, for every app: paragraphs (split by blank lines; single line
 * breaks become spaces), `**bold**` and `[label](https://…)` links, also inside bold. Anything else
 * stays literal text. Call it on text that passed `richTextSchema`.
 */
export function parseRichText(markdown: string): RichTextBlock[] {
  return markdown
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s*\n\s*/g, ' ').trim())
    .filter(Boolean)
    .map((paragraph) => inlineSpans(paragraph, false));
}

function inlineSpans(text: string, bold: boolean): RichTextSpan[] {
  const spans: RichTextSpan[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    const [whole, strong, label, url] = match;
    spans.push(...plainSpan(text.slice(last, match.index), bold));
    if (strong !== undefined) spans.push(...linkSpans(strong, true));
    else spans.push({ type: 'link', text: label || (url ?? ''), url: url ?? '', bold });
    last = match.index + whole.length;
  }
  spans.push(...plainSpan(text.slice(last), bold));
  return spans;
}

/** Inside bold, only links can nest. */
function linkSpans(text: string, bold: boolean): RichTextSpan[] {
  const spans: RichTextSpan[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK_WITH_LABEL)) {
    const [whole, label, url] = match;
    spans.push(...plainSpan(text.slice(last, match.index), bold));
    spans.push({ type: 'link', text: label || (url ?? ''), url: url ?? '', bold });
    last = match.index + whole.length;
  }
  spans.push(...plainSpan(text.slice(last), bold));
  return spans;
}

const LINK_WITH_LABEL = /\[([^[\]]*)\]\(([^\s()<>[\]]+)\)/g;
