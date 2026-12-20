import type { PageSummary } from '@mini/contracts';

export function isPagePublished(page: PageSummary): boolean {
  const draftVersion = page.draftVersion ?? page.publishedVersion;
  return page.publishedVersion !== null && draftVersion === page.publishedVersion;
}

export function pageVersion(page: PageSummary): number {
  return page.draftVersion ?? page.publishedVersion ?? 1;
}

export function pageUsageLabel(kind: PageSummary['kind']): string {
  if (kind === 'home') return 'Home';
  if (kind === 'stockDetail') return 'Detail';
  return 'Custom';
}

const pageKindOrder: Record<PageSummary['kind'], number> = {
  home: 0,
  stockDetail: 1,
  custom: 2,
};

/** System pages stay discoverable, followed by the most recently edited custom pages. */
export function sortPagesForStudio(pages: readonly PageSummary[]): PageSummary[] {
  return [...pages].sort(
    (first, second) =>
      pageKindOrder[first.kind] - pageKindOrder[second.kind] ||
      second.draftUpdatedAt - first.draftUpdatedAt,
  );
}

export function formatRelativeTime(timestamp: number, now = Date.now()): string {
  const elapsed = Math.max(0, now - timestamp);
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  if (hours < 48) return 'Yesterday';
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short' }).format(timestamp);
}
