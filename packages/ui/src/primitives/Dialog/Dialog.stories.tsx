import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button, Dialog, Text, type DialogProps } from '../..';

const meta = {
  title: 'Primitives/Dialog',
  component: Dialog,
  args: {
    open: true,
    onClose: () => {},
    closeLabel: 'Close',
    title: 'Turn on alerts? · تفعيل التنبيهات؟',
    icon: 'bell',
    children: (
      <Text variant="label" tone="secondary">
        We will tell you when a stock on your watchlist moves a lot. · سنخبرك عندما يتحرك سهم في
        قائمتك كثيرا.
      </Text>
    ),
  },
  render: function Controlled(args: DialogProps) {
    const [open, setOpen] = useState(args.open);
    const close = () => setOpen(false);
    return (
      <>
        <Button label="Open · افتح" onPress={() => setOpen(true)} />
        <Dialog
          {...args}
          open={open}
          onClose={close}
          actions={
            <>
              <Button label="Turn on · تفعيل" onPress={close} />
              <Button variant="secondary" label="Not now · ليس الآن" onPress={close} />
            </>
          }
        />
      </>
    );
  },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LongContent: Story = {
  args: {
    title: 'Disclaimer · إخلاء المسؤولية',
    icon: undefined,
    children: Array.from({ length: 20 }, (_, index) => (
      <Text key={index}>Prices are simulated and not advice. · الأسعار للمحاكاة وليست نصيحة.</Text>
    )),
  },
};
