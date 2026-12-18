import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { SplitView } from '.';

const props = {
  list: <Text>List</Text>,
  listLabel: 'Stocks',
  detailLabel: 'Stock details',
  empty: { title: 'Select a stock' },
};

it('asks for a choice while nothing is open, and shows the item once one is', async () => {
  const view = await render(<SplitView {...props} />);
  expect(screen.getByText('List')).toBeOnTheScreen();
  expect(screen.getByRole('header', { name: 'Select a stock' })).toBeOnTheScreen();
  await view.rerender(<SplitView {...props} detail={<Text>Apple</Text>} />);
  expect(screen.getByText('Apple')).toBeOnTheScreen();
  expect(screen.queryByText('Select a stock')).toBeNull();
});
