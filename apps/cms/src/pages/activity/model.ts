import type { CmsActivityEvent } from '@mini/contracts';

export const activityLabels: Record<CmsActivityEvent['type'], string> = {
  created: 'Created',
  draft_saved: 'Draft saved',
  published: 'Published',
  rolled_back: 'Rolled back',
};

export function activityAuthor(event: CmsActivityEvent): string {
  return event.actorName ?? event.actor ?? 'Unknown author';
}

export function activityAuthorKey(event: CmsActivityEvent): string {
  return event.actorId ?? event.actor ?? 'unknown';
}

export function activityTarget(event: CmsActivityEvent): string {
  const title = event.pageTitle ?? event.pageSlug;
  let version = event.version;
  const legacyPrefix = `${event.pageSlug}:published:`;
  if (
    version === undefined &&
    (event.type === 'published' || event.type === 'rolled_back') &&
    event.id.startsWith(legacyPrefix)
  ) {
    const legacy = event.id.slice(legacyPrefix.length);
    if (/^[1-9]\d*$/.test(legacy) && Number.isSafeInteger(Number(legacy))) version = Number(legacy);
  }
  return version === undefined ? title : `${title} · v${version}`;
}

export function activityNote(event: CmsActivityEvent): string {
  if (event.releaseNote !== undefined) return event.releaseNote || '—';
  return event.type === 'published' || event.type === 'rolled_back' ? event.summary : '—';
}

export function formatActivityTime(timestamp: number, now = Date.now()): string {
  const date = new Date(timestamp);
  const today = new Date(now);
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const time = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
  const day =
    date.toDateString() === today.toDateString()
      ? 'Today'
      : date.toDateString() === yesterday.toDateString()
        ? 'Yesterday'
        : new Intl.DateTimeFormat('en-GB', {
            day: 'numeric',
            month: 'short',
            ...(date.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {}),
          }).format(date);
  return `${day}, ${time}`;
}

export function activityFilterOptions(
  events: readonly CmsActivityEvent[],
  keyOf: (event: CmsActivityEvent) => string,
  labelOf: (event: CmsActivityEvent) => string,
) {
  const options = new Map<string, string>();
  // The API is newest-first, so preserve the latest known label for each identity.
  for (const event of events) {
    const key = keyOf(event);
    if (!options.has(key)) options.set(key, labelOf(event));
  }
  const counts = new Map<string, number>();
  for (const label of options.values()) counts.set(label, (counts.get(label) ?? 0) + 1);
  return [...options]
    .map(([value, label]) => ({
      value,
      label: (counts.get(label) ?? 0) > 1 ? `${label} (${value})` : label,
    }))
    .sort((a, b) => a.label.localeCompare(b.label));
}
