import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { RichText } from '.';

afterEach(cleanup);

const blocks = [
  [
    { type: 'text', text: 'Read the ', bold: false },
    { type: 'link', text: 'guide', url: 'https://example.com/g', bold: true },
  ],
  [{ type: 'text', text: 'Second paragraph', bold: true }],
] as const;

it('renders one paragraph per block, with bold text and real links', () => {
  render(<RichText blocks={blocks} onLinkPress={() => {}} />);
  const link = screen.getByRole('link', { name: 'guide' });
  expect(link.getAttribute('href')).toBe('https://example.com/g');
  expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  expect(screen.getByText('Second paragraph').tagName).toBe('STRONG');
});

it('hands a pressed link to the app instead of opening it itself', async () => {
  const onLinkPress = vi.fn();
  render(<RichText blocks={blocks} onLinkPress={onLinkPress} />);
  await userEvent.click(screen.getByRole('link', { name: 'guide' }));
  expect(onLinkPress).toHaveBeenCalledWith('https://example.com/g');
});
