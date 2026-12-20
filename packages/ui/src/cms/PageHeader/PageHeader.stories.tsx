import type { Meta, StoryObj } from '@storybook/react-vite';
import { PageHeader } from '../..';

const meta = {
  title: 'CMS/PageHeader',
  component: PageHeader,
  args: { title: 'Good morning', mark: true },
} satisfies Meta<typeof PageHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Home: Story = {};
export const Arabic: Story = { args: { title: 'صباح الخير' } };
export const WithoutMark: Story = { args: { title: 'Investing basics', mark: false } };
