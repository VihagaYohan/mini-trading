import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { StockCards } from '.';
import { cardsOf, sampleCards, sampleError } from '../samples';

afterEach(cleanup);

const props = {
  accessibilityLabel: 'Stocks to explore',
  loadingLabel: 'Loading',
  ...cardsOf(sampleCards, 'cards'),
  testID: 'cards',
};

it('is a sideways row by default and a grid when the CMS sets columns', () => {
  const { rerender } = render(<StockCards {...props} />);
  expect(screen.getByTestId('cards-row').className).toContain('ui:overflow-x-auto');
  rerender(<StockCards {...props} columns={2} />);
  expect(screen.getByTestId('cards-grid').className).toContain('ui:grid-cols-2');
});

it('makes each card one button named by its sentence', async () => {
  const onPress = vi.fn();
  render(<StockCards {...props} {...cardsOf([{ ...sampleCards[0]!, onPress }], 'cards')} />);
  await userEvent.click(screen.getByRole('button', { name: sampleCards[0]!.accessibilityLabel }));
  expect(onPress).toHaveBeenCalledOnce();
});

it('says it is busy while loading and shows an error with a retry', () => {
  const { rerender } = render(<StockCards {...props} loading />);
  expect(
    screen.getByRole('list', { name: 'Stocks to explore, Loading' }).getAttribute('aria-busy'),
  ).toBe('true');
  rerender(<StockCards {...props} error={sampleError} />);
  expect(screen.getByRole('button', { name: sampleError.retryLabel })).toBeTruthy();
});

it('reads a card once and swaps an old change for a clock', () => {
  render(<StockCards {...props} {...cardsOf([{ ...sampleCards[0]!, stale: true }], 'cards')} />);
  const card = screen.getByTestId(`cards-${sampleCards[0]!.symbol}`);
  expect(card.querySelector('[aria-hidden="true"]')).toBeTruthy();
  expect(screen.queryByText(sampleCards[0]!.changeText)).toBeNull();
});
