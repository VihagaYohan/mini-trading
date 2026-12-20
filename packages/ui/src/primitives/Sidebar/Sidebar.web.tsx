import { cn } from '../../internal/shadcn';
import { Press } from '../../internal/Press';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { MARK, sidebarWidth, type SidebarProps } from './Sidebar.types';

/** A `nav` of links or buttons on the start edge, the open one marked as the current page. */
export function Sidebar<Key extends string>({
  accessibilityLabel,
  items,
  selected,
  onSelect,
  variant = 'full',
  appName,
  footer,
  testID,
}: SidebarProps<Key>) {
  const web = variant === 'web';
  const full = variant !== 'rail';
  return (
    <nav
      aria-label={accessibilityLabel}
      data-testid={testID}
      className="ui:box-border ui:flex ui:h-full ui:shrink-0 ui:flex-col ui:border-e ui:border-border-subtle ui:bg-bg-surface"
      style={{
        width: sidebarWidth[variant],
        paddingTop: web ? 0 : 'var(--mt-space-32)',
        paddingBottom: web ? 'var(--mt-space-16)' : 0,
        paddingInline: web ? 'var(--mt-space-16)' : 'var(--mt-space-8)',
        gap: web ? 'var(--mt-space-8)' : 'var(--mt-space-12)',
      }}
    >
      {web ? (
        <div
          data-testid={testID && `${testID}-brand`}
          className="ui:flex ui:min-h-18 ui:items-center"
          style={{ gap: 'var(--mt-space-8)' }}
        >
          <Icon name="leaf" tone="brand" size="md" />
          <Text variant="titleMd" tone="brand" weight="semibold">
            {appName}
          </Text>
        </div>
      ) : (
        <div
          data-testid={testID && `${testID}-brand`}
          className={cn('ui:flex ui:flex-col', full ? 'ui:items-start' : 'ui:items-center')}
          style={{
            gap: full ? 0 : 'var(--mt-space-12)',
            paddingInline: full ? 'var(--mt-space-4)' : 0,
          }}
        >
          {/* Decoration: the name below it, or the label of the navigation, says it all. */}
          <span
            aria-hidden="true"
            className="ui:flex ui:shrink-0 ui:items-center ui:justify-center ui:rounded-lg ui:bg-brand-surface"
            style={{ width: MARK, height: MARK }}
          >
            <Icon name="leaf" tone="onBrandSurface" />
          </span>
          {full && (
            <Text variant="titleMd" tone="brand">
              {appName}
            </Text>
          )}
        </div>
      )}
      <ul
        className="ui:m-0 ui:flex ui:list-none ui:flex-col ui:p-0"
        style={{ gap: 'var(--mt-space-4)' }}
      >
        {items.map((item) => {
          const current = item.key === selected;
          return (
            <li key={item.key}>
              <Press
                onPress={() => onSelect(item.key)}
                href={item.href}
                current={current ? 'page' : false}
                ring="inside"
                testID={testID && `${testID}-${item.key}`}
                className={cn(
                  'ui:flex ui:w-full ui:min-w-0 ui:items-center ui:rounded-lg ui:border-0',
                  web ? 'ui:min-h-12' : 'ui:min-h-16',
                  full
                    ? 'ui:flex-row ui:gap-3 ui:px-3'
                    : 'ui:flex-col ui:justify-center ui:gap-1 ui:px-1',
                  current
                    ? web
                      ? 'ui:bg-brand-primary'
                      : 'ui:bg-nav-selected'
                    : 'ui:bg-transparent ui:hover:bg-border-subtle',
                )}
              >
                <Icon
                  name={item.icon}
                  tone={current ? (web ? 'onBrand' : 'brand') : web ? 'secondary' : 'muted'}
                />
                <Text
                  variant={full ? 'bodyMd' : 'caption'}
                  weight={web ? 'semibold' : current ? 'bold' : 'medium'}
                  tone={current ? (web ? 'onBrand' : 'brand') : web ? 'secondary' : 'muted'}
                  align={full ? 'start' : 'center'}
                  lines={1}
                >
                  {item.label}
                </Text>
              </Press>
            </li>
          );
        })}
      </ul>
      {web && footer && (
        <div
          className="ui:mt-auto ui:flex ui:flex-col"
          style={{ gap: 'var(--mt-space-4)' }}
          data-testid={testID && `${testID}-footer`}
        >
          {footer}
        </div>
      )}
    </nav>
  );
}
