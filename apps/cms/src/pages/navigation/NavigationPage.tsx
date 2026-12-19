import type { CmsNavigationItem } from '@mini/contracts';
import { Badge, Card, EmptyState, ErrorState, Input, Skeleton, Stack, Text } from '@sarwa/ui';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { CmsApi } from '@/api/client';

export function NavigationPage({ api }: { api: CmsApi }) {
  const navigation = useQuery({ queryKey: ['cms-navigation'], queryFn: api.navigation });
  const [search, setSearch] = useState('');
  const [version, setVersion] = useState('all');

  if (navigation.isPending) return <NavigationLoading />;
  if (navigation.error)
    return (
      <div className="cms-page-frame">
        <ErrorState
          layout="page"
          title="Could not load navigation"
          body={navigation.error.message}
          action={{ label: 'Retry', onPress: () => void navigation.refetch() }}
        />
      </div>
    );

  const versions = [
    ...new Set(
      navigation.data.flatMap((route) => (route.minimumVersion ? [route.minimumVersion] : [])),
    ),
  ];
  const query = search.trim().toLowerCase();
  const matching = navigation.data.filter((route) => {
    const text = [
      route.path,
      route.name,
      route.description,
      ...(route.parameters ?? []),
      ...(route.whereUsed ?? []),
    ]
      .join(' ')
      .toLowerCase();
    return text.includes(query) && (version === 'all' || route.minimumVersion === version);
  });
  const system = matching.filter((route) => route.source === 'system');
  const custom = matching.filter((route) => route.source === 'custom');

  return (
    <div className="cms-page-frame cms-navigation">
      <div className="cms-heading cms-navigation-heading">
        <Stack gap={8}>
          <Text variant="titleLg" heading={2}>
            Navigation
          </Text>
          <Text tone="secondary">Read-only route registry shared by web and mobile.</Text>
        </Stack>
        <span className="cms-navigation-badge">
          <Badge label="Read only" tone="neutral" />
        </span>
      </div>
      <div className="cms-toolbar cms-pages-toolbar cms-navigation-toolbar">
        <Input
          label="Search routes"
          hideLabel
          type="search"
          placeholder="Search routes"
          clearLabel="Clear search"
          value={search}
          onChange={setSearch}
        />
        <label className="cms-pages-filter">
          <ChevronDown size={16} aria-hidden="true" />
          <select
            aria-label="Minimum version"
            value={version}
            onChange={(event) => setVersion(event.target.value)}
          >
            <option value="all">All versions</option>
            {versions.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="cms-pages-table-card">
        <Card padding={0}>
          {system.length ? (
            <div
              className="cms-table cms-table--navigation"
              role="table"
              aria-label="Route registry"
            >
              <div className="cms-table__row cms-table__row--header" role="row">
                <span role="columnheader">Route</span>
                <span role="columnheader">Parameters</span>
                <span role="columnheader">Description</span>
                <span role="columnheader">Minimum version</span>
                <span role="columnheader">Where used</span>
              </div>
              {system.map((route) => (
                <RouteRow key={route.path} route={route} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon="noResults"
              title="No registry routes match"
              body="Try another route or minimum version."
            />
          )}
        </Card>
      </div>
      <div className="cms-navigation-custom" aria-label="Custom page routes">
        <Text variant="caption" tone="muted">
          Custom pages
        </Text>
        {custom.length ? (
          custom.map((route) => (
            <details className="cms-navigation-custom__item" key={route.path}>
              <summary>
                <Text variant="caption" tone="muted" ltr>
                  {route.path}
                </Text>
                {route.status === 'draft' && <Badge label="Draft" tone="warning" />}
                <ChevronDown size={14} aria-hidden="true" />
              </summary>
              <div className="cms-navigation-custom__details">
                <Text weight="semibold">{route.description ?? route.name}</Text>
                <Text variant="caption" tone="muted">
                  Where used ·{' '}
                  {route.whereUsed === undefined
                    ? 'Unavailable'
                    : route.whereUsed.join(' · ') || 'No references'}
                </Text>
              </div>
            </details>
          ))
        ) : (
          <Text variant="caption" tone="muted">
            No matching custom pages
          </Text>
        )}
      </div>
      <Text variant="caption" tone="muted">
        Widget references reflect saved page drafts.
      </Text>
    </div>
  );
}

function RouteRow({ route }: { route: CmsNavigationItem }) {
  return (
    <div className="cms-table__row" role="row">
      <span className="cms-navigation-path" role="cell" data-label="Route">
        <Text weight="bold" ltr>
          {route.path}
        </Text>
      </span>
      <span role="cell" data-label="Parameters">
        <Text ltr>
          {route.parameters === undefined ? 'Unavailable' : route.parameters.join(', ') || 'None'}
        </Text>
      </span>
      <span role="cell" data-label="Description">
        <Text>{route.description ?? 'Unavailable'}</Text>
      </span>
      <span role="cell" data-label="Minimum version">
        <Text ltr>{route.minimumVersion ?? 'Unavailable'}</Text>
      </span>
      <div role="cell" data-label="Where used">
        <RouteUsage references={route.whereUsed} />
      </div>
    </div>
  );
}

function RouteUsage({ references }: { references?: readonly string[] }) {
  if (!references) return <Text>Unavailable</Text>;
  if (references.length <= 2) return <Text>{references.join(' · ') || '—'}</Text>;
  return (
    <details className="cms-navigation-usage">
      <summary>
        <Text>{references[0]}</Text>
        <Text variant="caption" tone="muted">
          +{references.length - 1} more
        </Text>
        <ChevronDown size={14} aria-hidden="true" />
      </summary>
      <ul>
        {references.slice(1).map((reference) => (
          <li key={reference}>
            <Text>{reference}</Text>
          </li>
        ))}
      </ul>
    </details>
  );
}

function NavigationLoading() {
  return (
    <div className="cms-page-frame">
      <Stack gap={16}>
        <Skeleton width="35%" height={32} />
        <Skeleton height={44} />
        <Skeleton height={260} />
      </Stack>
    </div>
  );
}
