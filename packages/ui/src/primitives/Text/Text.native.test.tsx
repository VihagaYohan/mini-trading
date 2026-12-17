import { darkTheme, lightTheme } from '@sarwa/tokens';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { ThemeProvider } from '../../theme/ThemeProvider.native';
import { textStyles, type TextVariant } from '../../theme/typography';
import { Text } from './Text.native';

const styleOf = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style);

describe('Text on native', () => {
  it.each(Object.keys(textStyles) as TextVariant[])(
    'renders %s from the type scale',
    async (variant) => {
      await render(
        <Text variant={variant} testID="text">
          AAPL
        </Text>,
      );
      expect(styleOf('text').fontSize).toBe(lightTheme.fontSize[textStyles[variant].size]);
    },
  );

  it('uses the colours and the Arabic fonts of the provider', async () => {
    await render(
      <ThemeProvider theme="dark" language="ar">
        <Text testID="body">آبل</Text>
        <Text variant="titleLg" testID="title">
          الأسواق
        </Text>
      </ThemeProvider>,
    );
    expect(styleOf('body')).toMatchObject({
      color: darkTheme.color.textPrimary,
      fontFamily: 'IBM Plex Sans Arabic',
    });
    expect(styleOf('title').fontFamily).toBe('Amiri');
  });

  it('is a heading for screen readers', async () => {
    await render(<Text heading={2}>Markets</Text>);
    expect(screen.getByRole('header')).toHaveTextContent('Markets');
  });

  it('keeps the order of a price without changing the side it is aligned to', async () => {
    await render(
      <Text variant="price" testID="price">
        −$2.24
      </Text>,
    );
    expect(screen.getByTestId('price')).toHaveTextContent('⁦−$2.24⁩');
    expect(styleOf('price').textAlign).toBe('start');
  });

  it('continues the line and the style of the Text around it', async () => {
    await render(
      <Text variant="label">
        Today{' '}
        <Text tone="up" testID="inner">
          ▲ +1.20%
        </Text>
      </Text>,
    );
    expect(styleOf('inner')).toEqual({ color: lightTheme.color.priceUp });
  });

  it('warns about a label that React Native would ignore', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await render(
      <Text accessibilityLabel="Today, up 1.20 percent">
        Today <Text accessibilityLabel="Up 1.20 percent">▲ +1.20%</Text>
      </Text>,
    );
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('shows numbers in the same font in both languages', async () => {
    await render(
      <ThemeProvider theme="light" language="ar">
        <Text variant="price" testID="price">
          $189.20
        </Text>
      </ThemeProvider>,
    );
    expect(styleOf('price').fontFamily).toBe('Plus Jakarta Sans');
  });

  it('passes the label and the number of lines on', async () => {
    await render(
      <Text lines={2} accessibilityLabel="Up 1.20 percent">
        ▲ +1.20%
      </Text>,
    );
    expect(screen.getByLabelText('Up 1.20 percent').props.numberOfLines).toBe(2);
  });
});
