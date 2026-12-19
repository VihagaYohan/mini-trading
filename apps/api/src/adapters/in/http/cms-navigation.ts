import {
  ROUTE_PATHS,
  buildPath,
  sectionSchema,
  type CmsNavigationItem,
  type RouteName,
} from '@mini/contracts';
import type { CmsPageRecord } from '../../../application/ports/pages';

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
export function buildNavigationCatalogue(pages: readonly CmsPageRecord[]): CmsNavigationItem[] {
  const references = new Map<string, Set<string>>();
  const addReference = (path: string, label: string) => {
    const labels = references.get(path) ?? new Set<string>();
    labels.add(label);
    references.set(path, labels);
  };

  for (const { draft } of pages) {
    for (const raw of draft.sections) {
      const section = sectionSchema.safeParse(raw).data;
      if (!section) continue;
      const widget = section.widget.replace(/([a-z])([A-Z])/g, '$1 $2');
      const sectionName = 'title' in section.props ? section.props.title?.en : undefined;
      const label = `${draft.title.en} · ${sectionName ?? widget.charAt(0).toUpperCase() + widget.slice(1)}`;
      for (const action of Object.values(section.actions)) {
        if (action?.type === 'openStock') addReference(ROUTE_PATHS.stock, label);
        if (action?.type !== 'navigate') continue;
        addReference(ROUTE_PATHS[action.route.name], label);
        if (action.route.name === 'page') addReference(buildPath(action.route), label);
      }
    }
  }

  const system = (Object.keys(ROUTE_PATHS) as RouteName[]).map((name): CmsNavigationItem => {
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
      whereUsed: [...shell, ...(references.get(path) ?? [])],
    };
  });
  const custom = pages.flatMap(({ summary, draft }): CmsNavigationItem[] => {
    if (summary.kind !== 'custom') return [];
    const path = buildPath({ name: 'page', params: { slug: summary.slug } });
    return [
      {
        name: summary.slug,
        path,
        source: 'custom',
        status: summary.publishedVersion === null ? 'draft' : 'published',
        parameters: [],
        description: draft.title.en,
        minimumVersion: routeDetails.page.minimumVersion,
        whereUsed: [...(references.get(path) ?? [])],
      },
    ];
  });
  return [...system, ...custom];
}
