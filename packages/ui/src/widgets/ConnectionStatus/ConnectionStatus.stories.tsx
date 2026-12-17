import type { Meta, StoryObj } from '@storybook/react-vite';
import { ConnectionStatus, Stack } from '../..';

const meta = {
  title: 'Widgets/ConnectionStatus',
  component: ConnectionStatus,
  args: { status: 'reconnecting', message: 'Reconnecting… · جارٍ إعادة الاتصال…' },
} satisfies Meta<typeof ConnectionStatus>;

export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  render: (args) => (
    <Stack gap={12}>
      <ConnectionStatus {...args} />
      <ConnectionStatus
        status="offline"
        message="You are offline. · أنت غير متصل."
        retry={{ label: 'Retry · أعد', onPress: () => {} }}
      />
      <ConnectionStatus status="stale" message="Prices may be delayed · Updated 14:32" />
    </Stack>
  ),
};
