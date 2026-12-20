import { ROUTE_PATHS, widgetSchemas, type Section, type PageSummary } from '@mini/contracts';
import { Button, Input, Text } from '@sarwa/ui';
import { useState } from 'react';
import { describeAction } from '../../model';
import { Field } from '../fields/Field';
import type { SectionEditorProps } from './types';

export function Actions({
  section,
  onChange,
  pages,
}: SectionEditorProps & { pages: readonly PageSummary[] }) {
  const events = Object.keys(widgetSchemas[section.widget][1].shape.actions.shape);
  const [selected, setSelected] = useState(events[0] ?? '');
  const [tested, setTested] = useState(false);
  const actions = section.actions as Record<
    string,
    | {
        type: string;
        route?: { name: string; params?: Record<string, string> };
        symbol?: string;
        url?: string;
      }
    | undefined
  >;
  const action = actions[selected];
  const itemEvent = selected === 'onItemPress' || selected === 'onPricePress';
  const symbol = itemEvent ? '$item.symbol' : 'AAPL';
  const set = (next: unknown) => {
    setTested(false);
    onChange({ ...section, actions: { ...actions, [selected]: next } } as Section);
  };
  if (!events.length) return <Text tone="muted">This widget does not expose actions.</Text>;
  return (
    <>
      <Field
        label="Event"
        value={selected}
        onChange={(value) => {
          setSelected(value);
          setTested(false);
        }}
      >
        {events.map((event) => (
          <option key={event}>{event}</option>
        ))}
      </Field>
      <Field
        label="Action"
        value={action?.type ?? ''}
        onChange={(type) =>
          set(
            type === ''
              ? undefined
              : type === 'navigate'
                ? { type, route: { name: 'markets' } }
                : type === 'openUrl'
                  ? { type, url: '' }
                  : { type, symbol },
          )
        }
      >
        <option value="">None</option>
        <option value="navigate">Navigate to route</option>
        <option value="openStock">Open stock</option>
        <option value="toggleWatchlist">Toggle watchlist</option>
        <option value="openUrl">Open URL</option>
      </Field>
      {action?.type === 'navigate' && (
        <>
          <Field
            label="Route"
            value={action.route?.name ?? 'markets'}
            onChange={(name) =>
              set({
                type: 'navigate',
                route:
                  name === 'stock'
                    ? { name, params: { symbol } }
                    : name === 'page'
                      ? {
                          name,
                          params: {
                            slug: pages.find((page) => page.kind === 'custom')?.slug ?? '',
                          },
                        }
                      : { name },
              })
            }
          >
            {Object.entries(ROUTE_PATHS).map(([name, path]) => (
              <option key={name} value={name}>
                {path}
              </option>
            ))}
          </Field>
          {action.route?.name === 'stock' && (
            <Input
              label="Symbol"
              value={action.route.params?.symbol ?? ''}
              onChange={(value) =>
                set({ ...action, route: { name: 'stock', params: { symbol: value } } })
              }
              ltr
              hint={itemEvent ? 'Use $item.symbol for the tapped stock.' : undefined}
            />
          )}
          {action.route?.name === 'page' && (
            <Field
              label="Page"
              value={action.route.params?.slug ?? ''}
              onChange={(slug) => set({ ...action, route: { name: 'page', params: { slug } } })}
            >
              <option value="">Choose a page</option>
              {pages
                .filter((page) => page.kind === 'custom')
                .map((page) => (
                  <option key={page.slug} value={page.slug}>
                    {page.title.en}
                  </option>
                ))}
            </Field>
          )}
        </>
      )}
      {(action?.type === 'openStock' || action?.type === 'toggleWatchlist') && (
        <Input
          label="Symbol"
          value={action.symbol ?? ''}
          onChange={(value) => set({ ...action, symbol: value })}
          ltr
          hint={itemEvent ? 'Use $item.symbol for the tapped stock.' : undefined}
        />
      )}
      {action?.type === 'openUrl' && (
        <Input
          label="HTTPS URL"
          value={action.url ?? ''}
          onChange={(url) => set({ ...action, url })}
          ltr
        />
      )}
      {action && (
        <div>
          <Button
            label="Test action"
            variant="secondary"
            size="sm"
            onPress={() => setTested(true)}
          />
        </div>
      )}
      {tested && <p role="status">{describeAction(action)}</p>}
    </>
  );
}
