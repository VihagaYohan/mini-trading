import { pageContentSchema } from '@mini/contracts';
import { describe, expect, it } from 'vitest';
import { CMS_SEED_PAGES } from '../src/adapters/out/postgres/seed-cms';

describe('CMS demo seed', () => {
  it('contains valid, publishable pages with unique slugs and IDs', () => {
    expect(new Set(CMS_SEED_PAGES.map(({ id }) => id)).size).toBe(CMS_SEED_PAGES.length);
    expect(new Set(CMS_SEED_PAGES.map(({ content }) => content.slug)).size).toBe(
      CMS_SEED_PAGES.length,
    );

    for (const { content } of CMS_SEED_PAGES) {
      expect(pageContentSchema.parse(content)).toEqual(content);
    }
  });
});
