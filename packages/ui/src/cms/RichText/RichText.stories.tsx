import type { Meta, StoryObj } from '@storybook/react-vite';
import { RichText } from '../..';

const meta = {
  title: 'CMS/RichText',
  component: RichText,
  args: {
    onLinkPress: () => {},
    blocks: [
      [
        {
          type: 'text',
          text: 'Choose a time range, then drag across the line to compare ',
          bold: false,
        },
        { type: 'text', text: 'any two moments', bold: true },
        { type: 'text', text: '.', bold: false },
      ],
      [
        { type: 'text', text: 'Read the ', bold: false },
        { type: 'link', text: 'chart guide', url: 'https://example.com/charts', bold: false },
        { type: 'text', text: ' to learn more.', bold: false },
      ],
    ],
  },
} satisfies Meta<typeof RichText>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Arabic: Story = {
  args: {
    blocks: [
      [
        { type: 'text', text: 'اختر فترة زمنية، ثم اسحب على الخط لمقارنة ', bold: false },
        { type: 'text', text: 'لحظتين', bold: true },
        { type: 'text', text: '. سهم AAPL مثال جيد. ', bold: false },
        { type: 'link', text: 'دليل الرسوم', url: 'https://example.com/charts', bold: false },
      ],
    ],
  },
};
