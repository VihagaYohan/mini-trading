/**
 * A grey shape in place of content that loads. Screen readers skip it: say "Loading" once, for
 * the whole section.
 */
export interface SkeletonProps {
  /** Default: `line`. */
  shape?: 'line' | 'circle' | 'block';
  /** Default: all the room there is. For a circle: its diameter, 40 by default. */
  width?: number | `${number}%`;
  /** Default: 16 for a line, 120 for a block. */
  height?: number;
  /** On a `brand` card: a faint shape of the text colour there, as `border.subtle` glares on the green. */
  onBrandSurface?: boolean;
  testID?: string;
}

export function skeletonSize({ shape = 'line', width, height }: SkeletonProps) {
  if (shape === 'circle') {
    const diameter = typeof width === 'number' ? width : 40;
    return { width: diameter, height: diameter };
  }
  return { width: width ?? '100%', height: height ?? (shape === 'block' ? 120 : 16) } as const;
}
