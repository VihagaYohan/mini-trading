import { render, screen } from '@testing-library/react-native';
import { SectionHeader } from '.';

it('keeps "See all" on the screen next to a long title', async () => {
  await render(
    <SectionHeader
      title="الأسهم الأكثر ارتفاعًا وانخفاضًا في السوق اليوم بحسب التغير"
      action={{ label: 'عرض الكل', onPress: () => {} }}
      testID="header"
    />,
  );
  // The title sits in a Stack that takes the room left and shrinks, so the link stays in the row.
  expect(screen.getByTestId('header-title')).toHaveStyle({ flex: 1, flexShrink: 1 });
  expect(screen.getByRole('button', { name: 'عرض الكل' })).toBeOnTheScreen();
});
