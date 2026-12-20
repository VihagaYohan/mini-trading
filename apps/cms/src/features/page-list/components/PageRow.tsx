import type { PageSummary } from '@mini/contracts';
import { Badge, Text } from '@sarwa/ui';
import { Ellipsis } from 'lucide-react';
import { formatRelativeTime, isPagePublished, pageUsageLabel, pageVersion } from '../model';

export function PageRow({ page, onOpen }: { page: PageSummary; onOpen: (slug: string) => void }) {
  const published = isPagePublished(page);
  return (
    <div className="cms-table__row" role="row">
      <span role="cell" className="cms-page-name">
        <button type="button" className="cms-page-link" onClick={() => onOpen(page.slug)}>
          <Text weight="bold">{page.title.en}</Text>
        </button>
      </span>
      <span role="cell" data-label="Slug" className="cms-page-slug">
        <Text variant="caption" tone="muted" ltr>
          {page.slug}
        </Text>
      </span>
      <span
        role="cell"
        data-label="Status"
        className={
          published
            ? 'cms-page-status cms-page-status--published'
            : 'cms-page-status cms-page-status--draft'
        }
      >
        <Badge
          label={published ? 'Published' : 'Draft changes'}
          tone={published ? 'success' : 'warning'}
        />
      </span>
      <span role="cell" data-label="Version">
        <Text variant="caption" tone="muted">
          v{pageVersion(page)}
        </Text>
      </span>
      <span role="cell" data-label="Last edited">
        <Text variant="caption" tone="muted">
          {page.lastEditedBy ?? 'Mini Trade'} · {formatRelativeTime(page.draftUpdatedAt)}
        </Text>
      </span>
      <span role="cell" data-label="Used in">
        <Text variant="caption" tone="muted">
          {pageUsageLabel(page.kind)}
        </Text>
      </span>
      <span role="cell" className="cms-page-actions">
        <button
          type="button"
          className="cms-page-action"
          aria-label={`Open editor for ${page.title.en}`}
          onClick={() => onOpen(page.slug)}
        >
          <Ellipsis size={16} aria-hidden="true" />
        </button>
      </span>
    </div>
  );
}
