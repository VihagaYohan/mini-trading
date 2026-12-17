import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect } from 'react';
import { Button, ToastProvider, useToast, type ToastOptions } from '../..';

function Example(toast: ToastOptions) {
  const showToast = useToast();
  // Shown from the start, so that it can be seen without a click.
  useEffect(() => showToast(toast), [showToast, toast]);
  return <Button label="Show · اعرض" onPress={() => showToast(toast)} />;
}

const meta = {
  title: 'Primitives/Toast',
  component: Example,
  decorators: [
    (Story) => (
      <ToastProvider closeLabel="Close">
        <Story />
      </ToastProvider>
    ),
  ],
  args: { message: 'Added to your watchlist · أضيف إلى قائمتك' },
} satisfies Meta<typeof Example>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Goes away after five seconds. */
export const Success: Story = {};
export const Info: Story = { args: { tone: 'info', message: 'Draft saved · حفظت المسودة' } };
/** Stays until it is closed. */
export const ErrorWithAction: Story = {
  args: {
    tone: 'error',
    message: 'Your watchlist could not be saved. · تعذر حفظ قائمتك.',
    action: { label: 'Retry · أعد', onPress: () => {} },
  },
};
