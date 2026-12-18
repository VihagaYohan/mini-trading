import { cx } from '../../internal/cx';
import { Press } from '../../internal/Press';
import { navSelected } from '../../theme/nav';
import { Icon } from '../Icon';
import { Text } from '../Text';
import type { TabBarProps } from './TabBar.types';

/**
 * A `nav` of links or buttons, the open one marked as the current page. Not ARIA tabs: they would
 * promise a tab panel and arrow keys, and these change the page.
 */
export function TabBar<Key extends string>({
  accessibilityLabel,
  items,
  selected,
  onSelect,
  testID,
}: TabBarProps<Key>) {
  return (
    <nav
      aria-label={accessibilityLabel}
      data-testid={testID}
      className="ui:box-border ui:w-full ui:border-t ui:border-border-subtle ui:bg-bg-surface"
      style={{
        paddingInline: 'var(--mt-space-12)',
        paddingBottom: 'var(--mt-space-12)',
        paddingTop: 'var(--mt-space-4)',
      }}
    >
      <ul className="ui:m-0 ui:flex ui:list-none ui:p-0">
        {items.map((item) => {
          const current = item.key === selected;
          return (
            <li key={item.key} className="ui:flex ui:min-w-0 ui:flex-1">
              <Press
                onPress={() => onSelect(item.key)}
                href={item.href}
                current={current ? 'page' : false}
                ring="inside"
                testID={testID && `${testID}-${item.key}`}
                className={cx(
                  'ui:flex ui:min-h-14 ui:w-full ui:min-w-0 ui:flex-col ui:items-center ui:justify-center ui:gap-1 ui:rounded-lg ui:border-0 ui:px-1',
                  current ? navSelected.className : 'ui:bg-transparent ui:hover:bg-border-subtle',
                )}
              >
                <Icon name={item.icon} tone={current ? 'brand' : 'muted'} />
                <Text
                  variant="caption"
                  weight={current ? 'bold' : 'medium'}
                  tone={current ? 'brand' : 'muted'}
                  align="center"
                  lines={1}
                >
                  {item.label}
                </Text>
              </Press>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
