import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Sidebar, type NavItem } from '../..';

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

function Demo(props: { items: NavItem<Place>[]; label: string; variant?: 'full' | 'rail' }) {
  const [selected, setSelected] = useState<Place>('markets');
  return (
    <Sidebar
      accessibilityLabel={props.label}
      items={props.items}
      variant={props.variant}
      appName="Mini Trade"
      selected={selected}
      onSelect={setSelected}
    />
  );
}

const meta = { title: 'Primitives/Sidebar', component: Sidebar } satisfies Meta;

export default meta;
type Story = StoryObj;

export const Full: Story = { render: () => <Demo items={english} label="Main navigation" /> };
export const Rail: Story = {
  render: () => <Demo items={english} label="Main navigation" variant="rail" />,
};
export const Arabic: Story = { render: () => <Demo items={arabic} label="التنقل الرئيسي" /> };
export const ArabicRail: Story = {
  render: () => <Demo items={arabic} label="التنقل الرئيسي" variant="rail" />,
};
