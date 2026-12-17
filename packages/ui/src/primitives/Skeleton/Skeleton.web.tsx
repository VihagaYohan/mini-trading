import { cx } from '../../internal/cx';
import { skeletonSize, type SkeletonProps } from './Skeleton.types';

const RADIUS = { line: 'ui:rounded-sm', circle: 'ui:rounded-full', block: 'ui:rounded-lg' };

export function Skeleton(props: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      data-testid={props.testID}
      className={cx(
        'ui:max-w-full ui:shrink-0 ui:animate-pulse ui:bg-border-subtle ui:motion-reduce:animate-none',
        RADIUS[props.shape ?? 'line'],
      )}
      style={skeletonSize(props)}
    />
  );
}
