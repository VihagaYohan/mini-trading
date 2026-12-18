export interface AvatarProps {
  /** Person, company or symbol. Gives the initials. Without it: the icon of a person. */
  name?: string;
  /** Without it, or when it cannot be loaded, the initials show. A new `key` tries again. */
  imageUrl?: string | null;
  /** 40 or 54. Default: `sm`. */
  size?: 'sm' | 'md';
  /** Only when there is no name next to it. Without a label, screen readers skip it. */
  accessibilityLabel?: string;
  testID?: string;
}

export const avatarSizes = { sm: 40, md: 54 } as const;

/** "Maya Ali" → "MA", "AAPL" → "A", "مايا علي" → "مع" */
export const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    // Not `word[0]`, which cuts letters outside of the basic range in half.
    .map((word) => Array.from(word)[0] ?? '')
    .join('')
    .toUpperCase();
