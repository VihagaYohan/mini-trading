import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ThemeProvider } from '../../theme';
import { textStyles, type TextVariant } from '../../theme/typography';
import { Text } from '.';

afterEach(cleanup);

describe('Text on the web', () => {
  it.each(Object.keys(textStyles) as TextVariant[])('renders %s from the type scale', (variant) => {
    render(
      <Text variant={variant} testID="text">
        AAPL
      </Text>,
    );
    const { size } = textStyles[variant];
    const token = size.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
    expect(screen.getByTestId('text').classList).toContain(`ui:text-${token}`);
  });

  it('is a heading of the given level, or plain text', () => {
    render(
      <>
        <Text heading={2}>Markets</Text>
        <Text>Prices are simulated</Text>
      </>,
    );
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Markets');
    expect(screen.getAllByRole('heading')).toHaveLength(1);
  });

  it('keeps the order of a price without changing the side it is aligned to', () => {
    render(
      <ThemeProvider theme="light" language="ar">
        <Text variant="price" testID="price">
          −$2.24
        </Text>
        <Text testID="name">آبل</Text>
      </ThemeProvider>,
    );
    const price = screen.getByTestId('price');
    expect(price.querySelector('bdi')?.dir).toBe('ltr');
    expect(price.hasAttribute('dir')).toBe(false);
    expect(price.classList).toContain('ui:text-start');
    expect(screen.getByTestId('name').querySelector('bdi')).toBeNull();
  });

  it('continues the line and the style of the Text around it', () => {
    render(
      <Text variant="label" tone="muted">
        Today{' '}
        <Text tone="up" testID="inner">
          ▲ +1.20%
        </Text>
      </Text>,
    );
    const inner = screen.getByTestId('inner');
    expect([...inner.classList]).toEqual(['ui:text-price-up']);
    expect(inner.style.fontWeight).toBe('');
    expect(inner.style.lineHeight).toBe('');
  });

  it('is no heading inside a line of text', () => {
    render(
      <Text>
        Today <Text heading={2}>Markets</Text>
      </Text>,
    );
    expect(screen.queryByRole('heading')).toBeNull();
  });

  it('gives screen readers the label and not the symbols', () => {
    render(
      <Text tone="up" accessibilityLabel="Up 1.20 percent">
        ▲ +1.20%
      </Text>,
    );
    expect(screen.getByText('▲ +1.20%').getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByText('Up 1.20 percent').classList).toContain('ui:sr-only');
  });

  it('cuts long text after the given number of lines', () => {
    render(
      <Text lines={2} testID="text">
        A long text
      </Text>,
    );
    const { classList } = screen.getByTestId('text');
    expect(classList).toContain('ui:line-clamp-2');
    // `block` would switch the clamp off.
    expect(classList).not.toContain('ui:block');
  });
});

describe('ThemeProvider on the web', () => {
  it('sets theme, language and direction, and can be nested', () => {
    render(
      <ThemeProvider theme="light" language="en">
        <ThemeProvider theme="dark" language="ar">
          <Text testID="inner">آبل</Text>
        </ThemeProvider>
      </ThemeProvider>,
    );
    const scope = screen.getByTestId('inner').parentElement;
    expect(scope?.dataset.theme).toBe('dark');
    expect(scope?.lang).toBe('ar');
    expect(scope?.dir).toBe('rtl');
    // Only the outer one describes the page.
    const page = document.documentElement;
    expect([page.dataset.theme, page.lang, page.dir]).toEqual(['light', 'en', 'ltr']);
  });
});
