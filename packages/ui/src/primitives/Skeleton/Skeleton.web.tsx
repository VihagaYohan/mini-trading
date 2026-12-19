import { cva, cn } from '../../internal/shadcn';
import { skeletonSize, type SkeletonProps } from './Skeleton.types';

const skeletonVariants = cva(
  'ui:max-w-full ui:shrink-0 ui:animate-pulse ui:bg-border-subtle ui:motion-reduce:animate-none',
  {
    variants: {
      shape: { line: 'ui:rounded-sm', circle: 'ui:rounded-full', block: 'ui:rounded-lg' },
    },
    defaultVariants: { shape: 'line' },
  },
);

export function Skeleton(props: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      data-testid={props.testID}
      className={cn(skeletonVariants({ shape: props.shape }))}
      style={skeletonSize(props)}
    />
  );
}
