import { LoaderCircle } from 'lucide-react';
import { iconSizes } from '../primitives/Icon/Icon.types';
import { toneClasses } from '../theme/tones';
import type { Tone } from '../theme/tones.types';
import { cx } from './cx';

export const Spinner = ({ tone }: { tone: Tone }) => (
  <LoaderCircle
    aria-hidden="true"
    size={iconSizes.md}
    className={cx('ui:animate-spin ui:motion-reduce:animate-none', toneClasses[tone])}
  />
);
