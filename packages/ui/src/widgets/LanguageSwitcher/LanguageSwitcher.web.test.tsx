import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageSwitcher } from '.';

afterEach(cleanup);

it('names each language in itself', async () => {
  const onChange = vi.fn();
  render(<LanguageSwitcher accessibilityLabel="Language" value="en" onChange={onChange} />);
  await userEvent.click(screen.getByRole('radio', { name: 'العربية' }));
  expect(onChange).toHaveBeenCalledWith('ar');
});
