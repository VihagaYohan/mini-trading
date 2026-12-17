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
