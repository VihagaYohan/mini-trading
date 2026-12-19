import type { CmsTranslationEntry } from '@mini/contracts';

export type TranslationStatus = 'all' | CmsTranslationEntry['status'];

export function translationStatusLabel(status: CmsTranslationEntry['status']): string {
  if (status === 'translated') return 'OK';
  if (status === 'missing') return 'Missing Arabic';
  return 'Changed';
}

export function translationStatusTone(
  status: CmsTranslationEntry['status'],
): 'success' | 'warning' | 'neutral' {
  if (status === 'translated') return 'success';
  if (status === 'missing') return 'warning';
  return 'neutral';
}

export function formatTranslationTime(timestamp: number, now = Date.now()): string {
  const elapsed = Math.max(0, now - timestamp);
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  if (hours < 48) return 'Yesterday';
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short' }).format(timestamp);
}

export function matchesTranslation(
  entry: CmsTranslationEntry,
  search: string,
  namespace: string,
  status: TranslationStatus,
): boolean {
  const query = search.trim().toLowerCase();
  const searchable = `${entry.key} ${entry.namespace} ${entry.en} ${entry.ar}`.toLowerCase();
  return (
    (!query || searchable.includes(query)) &&
    (namespace === 'all' || entry.namespace === namespace) &&
    (status === 'all' || entry.status === status)
  );
}
