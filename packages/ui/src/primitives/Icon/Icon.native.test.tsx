import { render, screen } from '@testing-library/react-native';
import { I18nManager, StyleSheet } from 'react-native';
import { Icon } from './Icon.native';
import { iconNames } from './Icon.types';

afterEach(() => jest.restoreAllMocks());

it('is skipped by screen readers unless it has a label', async () => {
  await render(
    <>
      <Icon name="star" testID="plain" />
      <Icon name="star" accessibilityLabel="Saved" />
    </>,
  );
  expect(screen.getByTestId('plain', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.queryByTestId('plain', { includeHiddenElements: false })).toBeNull();
  expect(screen.getByRole('image', { name: 'Saved' })).toBeOnTheScreen();
});

it('turns around only the icons that point somewhere', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await render(
    <>
      {iconNames.map((name) => (
        <Icon key={name} name={name} testID={name} />
      ))}
    </>,
  );
  const mirrored = iconNames.filter((name) => {
    const { style } = screen.getByTestId(name, { includeHiddenElements: true }).props;
    return StyleSheet.flatten(style)?.transform;
  });
  expect(mirrored).toEqual(['back', 'forward', 'signOut']);
});
