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

  it('seeds the five Pages rows shown in the Content Studio design, then the legal pages Settings opens', () => {
    expect(CMS_SEED_PAGES.map(({ content }) => content.slug)).toEqual([
      'home',
      'stock-detail',
      'investing-basics',
      'market-outlook',
      'about-us',
      'privacy-policy',
      'terms-of-use',
      'open-source-licences',
    ]);
    expect(
      CMS_SEED_PAGES.map(({ draftVersion, publishedVersion }) => [draftVersion, publishedVersion]),
    ).toEqual([
      [6, 5],
      [4, 4],
      [3, 3],
      [2, 1],
      [1, 1],
      [1, 1],
      [1, 1],
      [1, 1],
    ]);
  });
});
