import { cva, cn } from '../../internal/shadcn';
import { skeletonSize, type SkeletonProps } from './Skeleton.types';

const skeletonVariants = cva(
  'ui:max-w-full ui:shrink-0 ui:animate-pulse ui:motion-reduce:animate-none',
  {
    variants: {
      onBrandSurface: { true: 'ui:bg-brand-on-surface/20', false: 'ui:bg-border-subtle' },
      shape: { line: 'ui:rounded-sm', circle: 'ui:rounded-full', block: 'ui:rounded-lg' },
    },
    defaultVariants: { shape: 'line', onBrandSurface: false },
  },
);

export function Skeleton(props: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      data-testid={props.testID}
      className={cn(
        skeletonVariants({ shape: props.shape, onBrandSurface: props.onBrandSurface ?? false }),
      )}
      style={skeletonSize(props)}
    />
  );
}
