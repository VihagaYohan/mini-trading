import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

interface Entry {
  id: string;
  type: 'story' | 'docs';
}

const { entries } = JSON.parse(readFileSync('storybook-static/index.json', 'utf8')) as {
  entries: Record<string, Entry>;
};
const stories = Object.values(entries).filter((entry) => entry.type === 'story');

/** Known problems, with the reason. Empty is the goal. */
const EXCEPTIONS: Record<string, string[]> = {
  // A row is one sentence for screen readers ("AAPL, Apple Inc., $189.20, up 1.20%"). It starts
  // with the symbol, so voice control finds it, but axe wants every text of the row in it as shown.
  'widgets-stockrow--in-a-list': ['label-content-name-mismatch'],
};

for (const theme of ['light', 'dark'] as const) {
  for (const language of ['en', 'ar'] as const) {
    test.describe(`${theme}, ${language}`, () => {
      for (const { id } of stories) {
        test(id, async ({ page }) => {
          await page.emulateMedia({ reducedMotion: 'reduce' });
          await page.goto(`/iframe.html?id=${id}&globals=theme:${theme};language:${language}`);
          // Not `toBeEmpty`, which counts text: some stories are only icons.
          await expect(page.locator('#storybook-root main > *').first()).toBeAttached();
          // A string: this file is checked without the types of the DOM.
          await page.evaluate('document.fonts.ready');
          const { violations } = await new AxeBuilder({ page })
            .include('#storybook-root')
            .disableRules(EXCEPTIONS[id] ?? [])
            .analyze();
          expect(
            violations.flatMap(({ id: rule, nodes }) =>
              nodes.map(
                ({ target, failureSummary }) => `${rule} ${target.join(' ')}: ${failureSummary}`,
              ),
            ),
          ).toEqual([]);
        });
      }
    });
  }
}
