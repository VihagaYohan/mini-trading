import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { FormEvent } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from '.';

afterEach(cleanup);

describe('Button on the web', () => {
  it('calls onPress with the mouse and the keyboard', async () => {
    const onPress = vi.fn();
    render(<Button label="Retry" onPress={onPress} />);
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await userEvent.keyboard('{Enter}');
    expect(onPress).toHaveBeenCalledTimes(2);
  });

  it('does nothing while disabled', async () => {
    const onPress = vi.fn();
    render(<Button label="Retry" onPress={onPress} disabled />);
    await userEvent.click(screen.getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('keeps its name and the focus while loading, but does not react', async () => {
    const onPress = vi.fn();
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    const form = (loading: boolean) => (
      <form onSubmit={onSubmit}>
        <Button label="Publish" onPress={onPress} loading={loading} submit />
      </form>
    );
    const { rerender } = render(form(false));
    await userEvent.tab();
    rerender(form(true));
    const button = screen.getByRole('button', { name: 'Publish' });
    expect(document.activeElement).toBe(button);
    expect(button.getAttribute('aria-busy')).toBe('true');
    await userEvent.click(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('sends a form only when asked to', async () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button label="Cancel" />
        <Button label="Save" submit />
      </form>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledOnce();
  });
});

describe('Button with an address', () => {
  it('is a link that hands normal clicks to the router and leaves new tabs to the browser', async () => {
    const onPress = vi.fn();
    render(<Button label="Open Market" href="#market" onPress={onPress} />);
    const link = screen.getByRole('link', { name: 'Open Market' });
    expect(link.getAttribute('href')).toBe('#market');
    await userEvent.click(link);
    expect(onPress).toHaveBeenCalledOnce();

    const user = userEvent.setup();
    await user.keyboard('{Control>}');
    await user.click(link);
    expect(onPress).toHaveBeenCalledOnce();
  });

  it('leads nowhere while disabled', async () => {
    const onPress = vi.fn();
    render(<Button label="Open Market" href="#market" onPress={onPress} disabled />);
    const link = screen.getByRole('link', { name: 'Open Market' });
    expect(link.hasAttribute('href')).toBe(false);
    expect(link.getAttribute('aria-disabled')).toBe('true');
    await userEvent.click(link);
    expect(onPress).not.toHaveBeenCalled();
  });
});

it('draws a link as text with no padding at the sides, so it lines up with what is below', () => {
  render(<Button variant="link" label="See all" onPress={() => {}} />);
  const button = screen.getByRole('button', { name: 'See all' });
  expect(button.className).toContain('ui:p-0');
  expect(button.className).not.toContain('ui:px-3');
});
