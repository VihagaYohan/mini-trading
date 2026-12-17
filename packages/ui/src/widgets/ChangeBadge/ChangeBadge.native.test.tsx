import { render, screen } from '@testing-library/react-native';
import { ChangeBadge } from '.';

it('shows an arrow, but does not read it aloud', async () => {
  await render(<ChangeBadge direction="down" text="−0.84%" variant="pill" />);
  expect(screen.getByText(/▼ −0.84%/)).toBeOnTheScreen();
  expect(screen.getByLabelText('−0.84%')).toBeOnTheScreen();
});
