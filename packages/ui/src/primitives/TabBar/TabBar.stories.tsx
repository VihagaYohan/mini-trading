import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { TabBar, type NavItem } from '../..';

type Place = 'home' | 'markets' | 'watchlist' | 'settings';

const english: NavItem<Place>[] = [
  { key: 'home', label: 'Home', icon: 'home' },
  { key: 'markets', label: 'Markets', icon: 'markets' },
  { key: 'watchlist', label: 'Watchlist', icon: 'star' },
  { key: 'settings', label: 'Settings', icon: 'settings' },
];
const arabic: NavItem<Place>[] = [
  { key: 'home', label: 'الرئيسية', icon: 'home' },
  { key: 'markets', label: 'الأسواق', icon: 'markets' },
  { key: 'watchlist', label: 'المفضلة', icon: 'star' },
  { key: 'settings', label: 'الإعدادات', icon: 'settings' },
];

function Demo({ items, label }: { items: NavItem<Place>[]; label: string }) {
  const [selected, setSelected] = useState<Place>('markets');
  return (
    <TabBar accessibilityLabel={label} items={items} selected={selected} onSelect={setSelected} />
  );
}

const meta = { title: 'Primitives/TabBar', component: TabBar } satisfies Meta;

export default meta;
type Story = StoryObj;

export const Default: Story = { render: () => <Demo items={english} label="Main navigation" /> };
export const Arabic: Story = { render: () => <Demo items={arabic} label="التنقل الرئيسي" /> };
export const NoneSelected: Story = {
  render: () => (
    <TabBar
      accessibilityLabel="Main navigation"
      items={english}
      selected={null}
      onSelect={() => {}}
    />
  ),
};
