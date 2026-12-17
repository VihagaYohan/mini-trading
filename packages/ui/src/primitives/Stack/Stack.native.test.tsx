import { render, screen } from '@testing-library/react-native';
import { StyleSheet, type ViewStyle } from 'react-native';
import { Card } from '../Card/Card.native';
import { ListItem } from '../List/List.native';
import { Stack } from './Stack.native';

it('takes its gaps from the tokens', async () => {
  await render(<Stack direction="row" gap={12} padding={4} justify="between" testID="stack" />);
  expect(screen.getByTestId('stack')).toHaveStyle({
    flexDirection: 'row',
    gap: 12,
    padding: 4,
    justifyContent: 'space-between',
  });
});

it('can be read aloud when it appears', async () => {
  await render(<Stack role="alert" testID="stack" />);
  expect(screen.getByTestId('stack').props).toMatchObject({
    accessibilityRole: 'alert',
    accessibilityLiveRegion: 'assertive',
  });
});

it('may shrink only where its parent is a row', async () => {
  await render(
    <Stack direction="row">
      <Stack testID="in a row" />
      <Card>
        <Stack testID="in a card in a row" />
      </Card>
      <ListItem title="AAPL" meta={<Stack testID="in a list item" />} />
    </Stack>,
  );
  const shrink = (id: string) =>
    (StyleSheet.flatten(screen.getByTestId(id).props.style) as ViewStyle).flexShrink;
  expect(shrink('in a row')).toBe(1);
  expect(shrink('in a card in a row')).toBe(0);
  expect(shrink('in a list item')).toBe(1);
});
