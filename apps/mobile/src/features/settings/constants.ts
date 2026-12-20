import type { ThemePreference } from '@sarwa/ui';

export const THEMES: readonly ThemePreference[] = ['light', 'dark', 'system'];

/** Legal pages are CMS pages, so their text changes without a release. */
export const ABOUT_PAGES = [
  { key: 'settings.privacy', slug: 'privacy-policy' },
  { key: 'settings.terms', slug: 'terms-of-use' },
  { key: 'settings.licences', slug: 'open-source-licences' },
] as const;
