import { Stack } from '../../primitives/Stack';

export interface SpacerProps {
  /** Default: `md`. 8, 16 or 32 points of room. */
  size?: 'sm' | 'md' | 'lg';
  testID?: string;
}

const HALF = { sm: 4, md: 8, lg: 16 } as const;

/** Room between two sections, from the space scale. Hidden from screen readers: it is empty. */
export function Spacer({ size = 'md', testID }: SpacerProps) {
  return <Stack padding={HALF[size]} testID={testID} />;
}
