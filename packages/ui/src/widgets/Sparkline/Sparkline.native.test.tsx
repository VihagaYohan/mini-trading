import { lightTheme } from '@sarwa/tokens';
import { render, screen } from '@testing-library/react-native';
import { processColor } from 'react-native';
import { Sparkline } from './Sparkline.native';

it('keeps its place without prices', async () => {
  const hidden = { includeHiddenElements: true };
  const { rerender } = await render(<Sparkline prices={[]} direction="up" testID="line" />);
  expect(screen.getByTestId('line', hidden)).toHaveStyle({ width: 64, height: 32 });
  expect(screen.getByTestId('line', hidden).children).toHaveLength(0);
  await rerender(<Sparkline prices={[1, 2]} direction="up" testID="line" />);
  expect(screen.getByTestId('line', hidden).children).toHaveLength(1);
});

it('has a larger size for cards, and the text colour of a brand surface', async () => {
  const hidden = { includeHiddenElements: true };
  await render(<Sparkline prices={[1, 2]} direction="up" size="lg" onBrandSurface testID="line" />);
  expect(screen.getByTestId('line', hidden)).toHaveStyle({ width: 120, height: 56 });
  // react-native-svg turns the colour into a number before the host view gets it.
  const stroke = { type: 0, payload: processColor(lightTheme.color.brandOnSurface) };
  expect(JSON.stringify(screen.toJSON())).toContain(`"stroke":${JSON.stringify(stroke)}`);
});
