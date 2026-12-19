import type { PageSummary } from '@mini/contracts';
import { describe, expect, it } from 'vitest';
import {
  formatRelativeTime,
  isPagePublished,
  pageUsageLabel,
  pageVersion,
  sortPagesForStudio,
} from './pages';

const page = (overrides: Partial<PageSummary> = {}): PageSummary => ({
  id: '00000000-0000-4000-8000-000000000001',
  slug: 'home',
  kind: 'home',
  title: { en: 'Home', ar: 'الرئيسية' },
  draftUpdatedAt: 0,
  publishedVersion: 5,
  ...overrides,
});

describe('CMS Pages presentation model', () => {
  it('marks a page with an unpublished draft revision as draft changes', () => {
    expect(isPagePublished(page({ draftVersion: 6 }))).toBe(false);
    expect(isPagePublished(page({ draftVersion: 5 }))).toBe(true);
    expect(isPagePublished(page())).toBe(true);
  });

  it('uses the draft revision for the visible version', () => {
    expect(pageVersion(page({ draftVersion: 6 }))).toBe(6);
    expect(pageVersion(page({ publishedVersion: null }))).toBe(1);
  });

  it.each([
    ['home', 'Home'],
    ['stockDetail', 'Detail'],
    ['custom', 'Custom'],
  ] as const)('maps %s pages to the design usage label', (kind, label) => {
    expect(pageUsageLabel(kind)).toBe(label);
  });

  it('formats recent editor activity in the same compact form as the design', () => {
    const now = Date.UTC(2026, 11, 19, 12);
    expect(formatRelativeTime(now - 4 * 60_000, now)).toBe('4 min ago');
    expect(formatRelativeTime(now - 2 * 60 * 60_000, now)).toBe('2 hr ago');
    expect(formatRelativeTime(now - 24 * 60 * 60_000, now)).toBe('Yesterday');
  });

  it('keeps system pages first and orders custom pages by most recent edit without mutating the response', () => {
    const pages = [
      page({ kind: 'custom', slug: 'older', draftUpdatedAt: 1 }),
      page({ kind: 'stockDetail', slug: 'stock-detail' }),
      page({ kind: 'custom', slug: 'newer', draftUpdatedAt: 2 }),
      page(),
    ];
    expect(sortPagesForStudio(pages).map(({ slug }) => slug)).toEqual([
      'home',
      'stock-detail',
      'newer',
      'older',
    ]);
    expect(pages[0]?.slug).toBe('older');
  });
});
