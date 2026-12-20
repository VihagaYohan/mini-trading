import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Input, type InputProps } from '../..';

function Field(props: Partial<InputProps>) {
  const [value, setValue] = useState(props.value ?? '');
  return <Input label="Headline · العنوان" {...props} value={value} onChange={setValue} />;
}

const meta = {
  title: 'Primitives/Input',
  component: Input,
  args: { label: 'Headline · العنوان', value: '', onChange: () => {} },
  render: (args) => <Field {...args} />,
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { placeholder: 'Welcome · مرحبا', hint: 'Up to 60 characters · حتى ٦٠ حرفا' },
};
export const Filled: Story = { args: { value: 'Good morning · صباح الخير' } };
export const WithError: Story = {
  args: { value: 'Hi', error: 'Write at least 5 characters. · اكتب ٥ أحرف على الأقل.' },
};
export const Disabled: Story = { args: { value: 'Good morning · صباح الخير', disabled: true } };
export const Search: Story = {
  args: {
    type: 'search',
    label: 'Search stocks',
    hideLabel: true,
    placeholder: 'Symbol or company · الرمز أو الشركة',
    value: 'AAPL',
    clearLabel: 'Clear',
  },
};
export const Number: Story = {
  args: { type: 'number', label: 'Target price · السعر المستهدف', value: '189.20' },
};
export const Password: Story = {
  args: { type: 'password', label: 'Password · كلمة المرور', value: 'correct horse' },
};
