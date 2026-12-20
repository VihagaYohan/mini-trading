import type { CmsTranslationEntry } from '@mini/contracts';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Skeleton,
  Stack,
  Text,
} from '@sarwa/ui';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, Pencil } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CmsApi } from '@/api/client';
import {
  formatTranslationTime,
  matchesTranslation,
  translationStatusLabel,
  translationStatusTone,
  type TranslationStatus,
} from './model';

export function TranslationsPage({
  api,
  onOpenPage,
  onOpenActivity,
  onOpenPages,
}: {
  api: CmsApi;
  onOpenPage: (slug: string) => void;
  onOpenActivity: () => void;
  onOpenPages: () => void;
}) {
  const translations = useQuery({ queryKey: ['cms-translations'], queryFn: api.translations });
  const [search, setSearch] = useState('');
  const [namespace, setNamespace] = useState('all');
  const [status, setStatus] = useState<TranslationStatus>('all');

  const namespaces = useMemo(
    () => [...new Set((translations.data?.entries ?? []).map((entry) => entry.namespace))].sort(),
    [translations.data?.entries],
  );
  const entries = useMemo(
    () =>
      (translations.data?.entries ?? []).filter((entry) =>
        matchesTranslation(entry, search, namespace, status),
      ),
    [namespace, search, status, translations.data?.entries],
  );

  if (translations.isPending) return <TranslationsLoading />;
  if (translations.error)
    return (
      <div className="cms-page-frame">
        <ErrorState
          layout="page"
          title="Translations unavailable"
          body={translations.error.message}
          action={{ label: 'Retry', onPress: () => void translations.refetch() }}
        />
      </div>
    );

  return (
    <div className="cms-page-frame cms-translations">
      <div className="cms-heading">
        <Stack gap={8}>
          <Text variant="titleLg" heading={2}>
            Translations
          </Text>
          <Text tone="secondary">Maintain English and Arabic strings for every app.</Text>
        </Stack>
        <div className="cms-translations-actions">
          <Button label="History" icon="clock" variant="secondary" onPress={onOpenActivity} />
          <Button label="Publish changes" onPress={onOpenPages} />
        </div>
      </div>

      <div className="cms-toolbar cms-translations-toolbar">
        <Input
          label="Search keys or strings"
          hideLabel
          value={search}
          onChange={setSearch}
          type="search"
          placeholder="Search keys or strings"
          clearLabel="Clear search"
        />
        <div className="cms-translations-filters">
          <TranslationFilter
            label="Namespace"
            value={namespace}
            onChange={setNamespace}
            options={[
              { value: 'all', label: 'Namespace' },
              ...namespaces.map((item) => ({ value: item, label: item })),
            ]}
          />
          <button
            type="button"
            className={`cms-translations-filter-toggle${status === 'missing' ? ' cms-translations-filter-toggle--active' : ''}`}
            aria-pressed={status === 'missing'}
            onClick={() => setStatus(status === 'missing' ? 'all' : 'missing')}
          >
            Missing Arabic
          </button>
          <button
            type="button"
            className={`cms-translations-filter-toggle${status === 'changed' ? ' cms-translations-filter-toggle--active' : ''}`}
            aria-pressed={status === 'changed'}
            onClick={() => setStatus(status === 'changed' ? 'all' : 'changed')}
          >
            Changed
          </button>
        </div>
      </div>

      <div className="cms-translations-table-card">
        <Card padding={0}>
          {entries.length ? (
            <div className="cms-translations-table-scroll">
              <div
                className="cms-table cms-table--translations"
                role="table"
                aria-label="Translations"
              >
                <div className="cms-table__row cms-table__row--header" role="row">
                  <span role="columnheader">Key</span>
                  <span role="columnheader">English</span>
                  <span role="columnheader">Arabic</span>
                  <span role="columnheader">Status</span>
                  <span role="columnheader">Last edited</span>
                  <span role="columnheader" aria-label="Actions" />
                </div>
                {entries.map((entry) => (
                  <TranslationRow key={entry.key} entry={entry} onOpenPage={onOpenPage} />
                ))}
              </div>
            </div>
          ) : (
            <EmptyState
              icon="noResults"
              title="No translations match"
              body="Try another search or filter."
            />
          )}
        </Card>
      </div>
      <div className="cms-page-summary">
        <Text variant="caption" tone="muted">
          {entries.length} of {translations.data.entries.length} page strings
        </Text>
        <Text variant="caption" tone="muted">
          Read-only catalogue · {translations.data.locale.toUpperCase()}
        </Text>
      </div>
    </div>
  );
}

function TranslationFilter({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
}) {
  return (
    <label className="cms-translations-filter">
      <ChevronDown size={16} aria-hidden="true" />
      <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function TranslationRow({
  entry,
  onOpenPage,
}: {
  entry: CmsTranslationEntry;
  onOpenPage: (slug: string) => void;
}) {
  return (
    <div className="cms-table__row" role="row">
      <span role="cell" className="cms-translation-key">
        <Text weight="semibold">{entry.key}</Text>
        <Text variant="caption" tone="muted">
          {entry.namespace}
        </Text>
      </span>
      <span role="cell" className="cms-translation-value">
        <Text>{entry.en}</Text>
      </span>
      <span role="cell" className="cms-translation-value" dir="rtl">
        <Text>{entry.ar || '—'}</Text>
      </span>
      <span role="cell">
        <Badge
          label={translationStatusLabel(entry.status)}
          tone={translationStatusTone(entry.status)}
        />
      </span>
      <span role="cell">
        <Text variant="caption" tone="muted">
          {formatTranslationTime(entry.updatedAt)}
        </Text>
      </span>
      <span role="cell" className="cms-translation-actions">
        <button
          type="button"
          className="cms-translation-action"
          aria-label={`Open ${entry.pageSlug} page editor`}
          title="Open page editor"
          onClick={() => onOpenPage(entry.pageSlug)}
        >
          <Pencil size={16} aria-hidden="true" />
        </button>
      </span>
    </div>
  );
}

function TranslationsLoading() {
  return (
    <div className="cms-page-frame">
      <Skeleton width={220} />
      <Skeleton width={360} />
      <Card padding={0}>
        <Stack gap={12}>
          {[1, 2, 3, 4].map((row) => (
            <Skeleton key={row} width="100%" />
          ))}
        </Stack>
      </Card>
    </div>
  );
}
