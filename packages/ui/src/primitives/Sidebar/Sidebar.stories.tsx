import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Sidebar, SidebarSelect, type NavItem } from '../..';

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

function Demo(props: {
  items: NavItem<Place>[];
  label: string;
  variant?: 'full' | 'rail' | 'web';
}) {
  const [selected, setSelected] = useState<Place>('markets');
  const [language, setLanguage] = useState<'en' | 'ar'>('en');
  return (
    <Sidebar
      accessibilityLabel={props.label}
      items={props.items}
      variant={props.variant}
      appName="Mini Trade"
      selected={selected}
      onSelect={setSelected}
      footer={
        props.variant === 'web' && (
          <SidebarSelect
            icon="language"
            accessibilityLabel="Language"
            value={language}
            options={[
              { value: 'en', label: 'English', lang: 'en' },
              { value: 'ar', label: 'العربية', lang: 'ar' },
            ]}
            onChange={setLanguage}
          />
        )
      }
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

/** `Web · Markets · 1440`: one-row brand, filled selection and settings at the bottom. */
export const Web: Story = {
  render: () => <Demo items={english} label="Main navigation" variant="web" />,
};

/** The same in Arabic: the list opens under its row and lines up with the start (right) edge. */
export const WebArabic: Story = {
  render: () => <Demo items={arabic} label="التنقل الرئيسي" variant="web" />,
};
