import {
  ROUTE_PATHS,
  buildPath,
  sectionSchema,
  type CmsNavigationItem,
  type RouteName,
} from '@mini/contracts';
import type { CmsPageDraft } from '../../../application/ports/pages';

// Compatibility targets from the CMS route reference design. They are informational.
const routeDetails = {
  home: { description: 'Home and discovery', minimumVersion: '1.0.0', shell: ['Main navigation'] },
  markets: { description: 'Stock directory', minimumVersion: '1.0.0', shell: ['Main navigation'] },
  stock: { description: 'Stock details', minimumVersion: '1.0.0', shell: ['Stock lists'] },
  watchlist: { description: 'Saved stocks', minimumVersion: '1.0.0', shell: ['Main navigation'] },
  settings: {
    description: 'Preferences and account',
    minimumVersion: '1.0.0',
    shell: ['Main navigation', 'Account menu'],
  },
  page: { description: 'Custom CMS page', minimumVersion: '1.1.0', shell: [] },
  alerts: { description: 'Price alerts (planned)', minimumVersion: '1.2.0', shell: [] },
} satisfies Record<RouteName, { description: string; minimumVersion: string; shell: string[] }>;

/** Report references in the current saved drafts, the same content editors see in Studio. */
export function buildNavigationCatalogue(
  pages: readonly CmsPageDraft[],
): Required<CmsNavigationItem>[] {
  const references = new Map<string, Map<string, string>>();
  const addReference = (path: string, identifier: string, label: string) => {
    const labels = references.get(path) ?? new Map<string, string>();
    labels.set(identifier, label);
    references.set(path, labels);
  };
  const referencesFor = (path: string): string[] => {
    const labels = references.get(path);
    if (!labels) return [];
    const counts = new Map<string, number>();
    for (const label of labels.values()) counts.set(label, (counts.get(label) ?? 0) + 1);
    return [...labels].map(([identifier, label]) =>
      (counts.get(label) ?? 0) > 1 ? `${label} (${identifier})` : label,
    );
  };

  for (const { draft } of pages) {
    for (const raw of draft.sections) {
      const section = sectionSchema.safeParse(raw).data;
      if (!section) continue;
      const widget = section.widget.replace(/([a-z])([A-Z])/g, '$1 $2');
      const sectionName = 'title' in section.props ? section.props.title?.en : undefined;
      const label = `${draft.title.en} · ${sectionName ?? widget.charAt(0).toUpperCase() + widget.slice(1)}`;
      const identifier = `${draft.slug}/${section.id}`;
      for (const action of Object.values(section.actions)) {
        if (action?.type === 'openStock') addReference(ROUTE_PATHS.stock, identifier, label);
        if (action?.type !== 'navigate') continue;
        addReference(ROUTE_PATHS[action.route.name], identifier, label);
        if (action.route.name === 'page') addReference(buildPath(action.route), identifier, label);
      }
    }
  }

  const system = (Object.keys(ROUTE_PATHS) as RouteName[]).map(
    (name): Required<CmsNavigationItem> => {
      const path = ROUTE_PATHS[name];
      const { description, minimumVersion, shell } = routeDetails[name];
      return {
        name,
        path,
        source: 'system',
        status: 'published',
        parameters: Array.from(path.matchAll(/:(\w+)/g), (match) => match[1]!),
        description,
        minimumVersion,
        whereUsed: [...shell, ...referencesFor(path)],
      };
    },
  );
  const custom = pages.flatMap(({ publishedVersion, draft }): Required<CmsNavigationItem>[] => {
    if (draft.kind !== 'custom') return [];
    const path = buildPath({ name: 'page', params: { slug: draft.slug } });
    return [
      {
        name: draft.slug,
        path,
        source: 'custom',
        status: publishedVersion === null ? 'draft' : 'published',
        parameters: [],
        description: draft.title.en,
        minimumVersion: routeDetails.page.minimumVersion,
        whereUsed: referencesFor(path),
      },
    ];
  });
  return [...system, ...custom];
}
