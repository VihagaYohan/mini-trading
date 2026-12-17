import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Switch } from '../..';

const meta = {
  title: 'Primitives/Switch',
  component: Switch,
  args: { value: true, onChange: () => {}, accessibilityLabel: 'Alerts' },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Toggle: Story = {
  render: function ToggleStory(args) {
    const [value, setValue] = useState(args.value);
    return <Switch {...args} value={value} onChange={setValue} />;
  },
};
export const Off: Story = { args: { value: false } };
export const Disabled: Story = { args: { disabled: true } };
