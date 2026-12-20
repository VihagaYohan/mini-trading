import { SegmentedControl } from '../../primitives/SegmentedControl';

// Each language in itself, so that people find theirs. Never translated.
export const LANGUAGES = [
  { value: 'en', label: 'English', lang: 'en' },
  { value: 'ar', label: 'العربية', lang: 'ar' },
] as const;

export interface LanguageSwitcherProps {
  /** Translated: "Language". */
  accessibilityLabel: string;
  value: 'en' | 'ar';
  onChange: (language: 'en' | 'ar') => void;
  /** While the texts load or the app restarts. */
  switching?: boolean;
  testID?: string;
}

export const LanguageSwitcher = ({ switching, ...props }: LanguageSwitcherProps) => (
  <SegmentedControl {...props} options={LANGUAGES} disabled={switching} />
);
