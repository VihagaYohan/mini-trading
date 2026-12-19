import type { Meta, StoryObj } from '@storybook/react-vite';
import { Divider, SectionHeader, Spacer, Stack } from '../..';

const meta = {
  title: 'CMS/SectionHeader',
  component: SectionHeader,
  args: { title: 'Your watchlist', action: { label: 'See all', onPress: () => {} } },
} satisfies Meta<typeof SectionHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithoutAction: Story = { args: { title: 'أكثر الأسهم حركة', action: undefined } };

/** Divider and Spacer between two headers. */
export const Separators: Story = {
  render: (args) => (
    <Stack>
      <SectionHeader {...args} />
      <Spacer size="sm" />
      <Divider />
      <Spacer size="lg" />
      <SectionHeader title="Top movers" />
    </Stack>
  ),
};
