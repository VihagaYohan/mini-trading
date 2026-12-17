import { z } from 'zod';
import { slugSchema, symbolSchema } from './primitives';

/** One path per screen: the web URL and, after `sarwa:/`, the mobile deep link. */
export const ROUTE_PATHS = {
  home: '/',
  markets: '/markets',
  stock: '/markets/:symbol',
  watchlist: '/watchlist',
  settings: '/settings',
  page: '/page/:slug',
  alerts: '/alerts',
} as const;
export type RouteName = keyof typeof ROUTE_PATHS;

/** `symbol` is a parameter so that CMS actions can also accept a binding there. */
export const createRouteSchema = <S extends z.ZodType<string>>(symbol: S) =>
  z.discriminatedUnion('name', [
    z.object({ name: z.literal('home') }),
    z.object({ name: z.literal('markets') }),
    z.object({ name: z.literal('stock'), params: z.object({ symbol }) }),
    z.object({ name: z.literal('watchlist') }),
    z.object({ name: z.literal('settings') }),
    z.object({ name: z.literal('page'), params: z.object({ slug: slugSchema }) }),
    z.object({ name: z.literal('alerts') }),
  ]);

export const routeSchema = createRouteSchema(symbolSchema);
export type Route = z.infer<typeof routeSchema>;

/** `{ name: 'stock', params: { symbol: 'AAPL' } }` → `/markets/AAPL` */
export function buildPath(route: Route): string {
  const params: Record<string, string> = 'params' in route ? route.params : {};
  return ROUTE_PATHS[route.name].replace(/:(\w+)/g, (_match, name: string) => params[name] ?? '');
}

const segmentsOf = (path: string) => path.split('/').filter(Boolean);

/** The reverse of `buildPath`. Ignores the query and hash. Returns null for an unknown path. */
export function matchPath(path: string): Route | null {
  const actual = segmentsOf(path.replace(/[?#].*$/, ''));
  for (const [name, pattern] of Object.entries(ROUTE_PATHS)) {
    const expected = segmentsOf(pattern);
    if (expected.length !== actual.length) continue;
    const params: Record<string, string> = {};
    const matches = expected.every((segment, index) => {
      const value = actual[index] ?? '';
      if (!segment.startsWith(':')) return segment === value;
      params[segment.slice(1)] = value;
      return true;
    });
    if (matches) return routeSchema.safeParse({ name, params }).data ?? null;
  }
  return null;
}
