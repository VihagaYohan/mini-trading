import type { CmsActivityEvent } from '@mini/contracts';
import { Badge, Card, EmptyState, ErrorState, Skeleton, Stack, Text } from '@sarwa/ui';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown } from 'lucide-react';
import { useRef, useState, type Ref } from 'react';
import type { CmsApi } from '@/api/client';
import {
  activityAuthor,
  activityAuthorKey,
  activityFilterOptions,
  activityLabels,
  activityNote,
  activityTarget,
  formatActivityTime,
} from './model';

export function ActivityPage({ api }: { api: CmsApi }) {
  const activity = useQuery({ queryKey: ['cms-activity'], queryFn: api.activity });
  const [page, setPage] = useState('');
  const [author, setAuthor] = useState('');
  const [type, setType] = useState('');
  const pageFilterRef = useRef<HTMLSelectElement>(null);

  if (activity.isPending) return <ActivityLoading />;
  if (activity.error)
    return (
      <div className="cms-page-frame">
        <ErrorState
          layout="page"
          title="Could not load activity"
          body={activity.error.message}
          action={{ label: 'Retry', onPress: () => void activity.refetch() }}
        />
      </div>
    );

  const events = activity.data;
  const pages = activityFilterOptions(
    events,
    (event) => event.pageSlug,
    (event) => event.pageTitle ?? event.pageSlug,
  );
  const authors = activityFilterOptions(events, activityAuthorKey, activityAuthor);
  const types = Object.entries(activityLabels).map(([value, label]) => ({ value, label }));
  const selectedPage = pages.some(({ value }) => value === page) ? page : '';
  const selectedAuthor = authors.some(({ value }) => value === author) ? author : '';
  const matching = events.filter(
    (event) =>
      (!selectedPage || event.pageSlug === selectedPage) &&
      (!selectedAuthor || activityAuthorKey(event) === selectedAuthor) &&
      (!type || event.type === type),
  );
  const filtered = Boolean(selectedPage || selectedAuthor || type);
  const now = Date.now();

  return (
    <div className="cms-page-frame cms-activity">
      <div className="cms-heading cms-readonly-heading">
        <Stack gap={8}>
          <Text variant="titleLg" heading={2}>
            Activity
          </Text>
          <Text tone="secondary">Review publication notes and version changes.</Text>
        </Stack>
        <span className="cms-readonly-badge">
          <Badge label="Read only" tone="neutral" />
        </span>
      </div>
      <div className="cms-activity-filters" role="group" aria-label="Activity filters">
        <ActivityFilter
          label="Page"
          allLabel="All pages"
          value={selectedPage}
          onChange={setPage}
          options={pages}
          selectRef={pageFilterRef}
        />
        <ActivityFilter
          label="Author"
          allLabel="All users"
          value={selectedAuthor}
          onChange={setAuthor}
          options={authors}
        />
        <ActivityFilter
          label="Action type"
          allLabel="All types"
          value={type}
          onChange={setType}
          options={types}
        />
      </div>
      <span className="cms-sr-only" role="status">
        {matching.length} activity {matching.length === 1 ? 'entry' : 'entries'}
      </span>
      <div className="cms-pages-table-card">
        <Card padding={0}>
          {matching.length ? (
            <div
              className="cms-table cms-table--activity"
              role="table"
              aria-label="Activity history"
            >
              <div className="cms-table__row cms-table__row--header" role="row">
                {['Time', 'Author', 'Action', 'Target', 'Release note'].map((label) => (
                  <span key={label} role="columnheader">
                    {label}
                  </span>
                ))}
              </div>
              {matching.map((event) => (
                <ActivityRow key={event.id} event={event} now={now} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={filtered ? 'noResults' : 'clock'}
              title={filtered ? 'No activity matches' : 'No activity yet'}
              body={
                filtered
                  ? 'Try a different page, author or action type.'
                  : 'Publication history and draft changes will appear here.'
              }
              action={
                filtered
                  ? {
                      label: 'Clear filters',
                      onPress: () => {
                        setPage('');
                        setAuthor('');
                        setType('');
                        pageFilterRef.current?.focus();
                      },
                    }
                  : undefined
              }
            />
          )}
        </Card>
      </div>
      {events.length === 100 && (
        <Text variant="caption" tone="muted">
          Showing the 100 most recent activity entries.
        </Text>
      )}
    </div>
  );
}

function ActivityFilter({
  label,
  allLabel,
  value,
  onChange,
  options,
  selectRef,
}: {
  label: string;
  allLabel: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
  selectRef?: Ref<HTMLSelectElement>;
}) {
  return (
    <label className="cms-pages-filter">
      <ChevronDown size={16} aria-hidden="true" />
      <select
        ref={selectRef}
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function ActivityRow({ event, now }: { event: CmsActivityEvent; now: number }) {
  const published = event.type === 'published';
  const rollback = event.type === 'rolled_back';
  const badgeClass = published
    ? 'cms-page-status--published'
    : rollback
      ? 'cms-page-status--draft'
      : '';
  return (
    <div className="cms-table__row" role="row">
      <span role="cell" className="cms-activity-time" data-label="Time">
        <time dateTime={new Date(event.at).toISOString()}>
          <Text weight="bold">{formatActivityTime(event.at, now)}</Text>
        </time>
      </span>
      <span role="cell" data-label="Author">
        <Text>{activityAuthor(event)}</Text>
      </span>
      <span role="cell" data-label="Action" className={`cms-page-status ${badgeClass}`}>
        <Badge
          label={activityLabels[event.type]}
          tone={published ? 'success' : rollback ? 'warning' : 'neutral'}
        />
      </span>
      <span role="cell" data-label="Target">
        <Text>{activityTarget(event)}</Text>
      </span>
      <span role="cell" data-label="Release note">
        <Text>{activityNote(event)}</Text>
      </span>
    </div>
  );
}

function ActivityLoading() {
  return (
    <div className="cms-page-frame">
      <Stack gap={16}>
        <Skeleton width="35%" height={32} />
        <Skeleton height={42} />
        <Skeleton height={260} />
      </Stack>
    </div>
  );
}
