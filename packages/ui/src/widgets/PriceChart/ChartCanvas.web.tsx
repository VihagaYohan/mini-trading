import { useId, type KeyboardEvent, type PointerEvent } from 'react';
import { cn } from '../../internal/shadcn';
import { areaPath, linePath } from '../../internal/plot';
import { Text } from '../../primitives/Text';
import {
  AXIS_HEIGHT,
  axisTimes,
  GRID_LINES,
  isolate,
  LINE_WIDTH,
  type ChartCanvasProps,
} from './PriceChart.types';
import { useChart } from './useChart';

/** The drawing stretches to its box, so it needs no measuring. Lines keep their width. */
const BOX = 100;
const percent = (fraction: number) => `${fraction * 100}%`;

export function ChartCanvas({
  points,
  live,
  accessibilityLabel,
  formatPrice,
  formatTime,
  formatAxis,
  height,
  testID,
}: ChartCanvasProps) {
  const gradient = useId();
  const chart = useChart({ points, formatPrice, formatTime });
  const { drawing, active, last, tooltip, spoken } = chart;

  const onPointer = (event: PointerEvent<HTMLElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    if (width) chart.selectAt((event.clientX - left) / width);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const actions: Record<string, () => void> = {
      // The chart runs left to right in Arabic too.
      ArrowLeft: () => chart.step(-1),
      ArrowDown: () => chart.step(-1),
      ArrowRight: () => chart.step(1),
      ArrowUp: () => chart.step(1),
      PageDown: () => chart.step(-10),
      PageUp: () => chart.step(10),
      Home: () => chart.select(0),
      End: () => chart.select(last),
    };
    const action = actions[event.key];
    if (event.key === 'Escape') chart.clear();
    if (!action || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    action();
  };

  const dot = (index: number, className: string) => (
    <span
      className={cn(
        'ui:pointer-events-none ui:absolute ui:-translate-1/2 ui:rounded-full ui:bg-chart-line',
        className,
      )}
      style={{ left: percent(drawing[index]!.x), top: percent(drawing[index]!.y) }}
    />
  );

  return (
    <div dir="ltr" data-testid={testID}>
      <div
        role="slider"
        tabIndex={0}
        aria-label={accessibilityLabel}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={spoken.index}
        aria-valuetext={spoken.text}
        onPointerDown={onPointer}
        onPointerMove={onPointer}
        onPointerLeave={chart.clear}
        onPointerCancel={chart.clear}
        onKeyDown={onKeyDown}
        // Reads the price of now, not of when the page opened.
        // After a click, a point is chosen already.
        onFocus={active === null ? chart.clear : undefined}
        onBlur={chart.clear}
        className="ui:relative ui:touch-pan-y ui:rounded-sm ui:select-none ui:focus-visible:outline-2 ui:focus-visible:outline-offset-2 ui:focus-visible:outline-border-focus"
        style={{ height: height - (formatAxis ? AXIS_HEIGHT : 0) }}
      >
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${BOX} ${BOX}`}
          preserveAspectRatio="none"
          className="ui:absolute ui:inset-0 ui:size-full ui:overflow-visible"
        >
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--mt-color-chart-area-top)' }} />
            <stop offset="1" style={{ stopColor: 'var(--mt-color-chart-area-bottom)' }} />
          </linearGradient>
          {GRID_LINES.map((y) => (
            <path
              key={y}
              d={`M0 ${y * BOX}H${BOX}`}
              vectorEffect="non-scaling-stroke"
              className="ui:stroke-chart-grid"
            />
          ))}
          <path d={areaPath(drawing, BOX, BOX)} fill={`url(#${gradient})`} />
          <path
            d={linePath(drawing, BOX, BOX)}
            fill="none"
            strokeWidth={LINE_WIDTH}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            className="ui:stroke-chart-line"
          />
        </svg>
        {active === null || !tooltip ? (
          <>
            {live &&
              dot(
                last,
                'ui:size-[18px] ui:animate-ping ui:opacity-20 ui:motion-reduce:animate-none',
              )}
            {dot(last, 'ui:size-2')}
          </>
        ) : (
          <>
            <span
              className="ui:pointer-events-none ui:absolute ui:inset-y-0 ui:w-px ui:bg-chart-crosshair"
              style={{ left: percent(drawing[active]!.x) }}
            />
            {dot(active, 'ui:box-content ui:size-2 ui:border-2 ui:border-bg-surface')}
            <span
              data-testid={testID && `${testID}-tooltip`}
              className="ui:pointer-events-none ui:absolute ui:top-0 ui:flex ui:gap-2 ui:rounded-md ui:bg-brand-primary ui:px-3 ui:py-2 ui:whitespace-nowrap"
              // Moves back by the same share of its own width, so it never leaves the chart.
              style={{
                left: percent(drawing[active]!.x),
                transform: `translateX(-${percent(drawing[active]!.x)})`,
              }}
            >
              <Text variant="label" weight="semibold" tone="onBrand" ltr>
                {tooltip.price}
              </Text>
              <Text variant="label" tone="onBrand">
                {tooltip.time}
              </Text>
            </span>
          </>
        )}
      </div>
      {formatAxis && (
        <div
          aria-hidden="true"
          className="ui:flex ui:items-end ui:justify-between"
          style={{ height: AXIS_HEIGHT }}
        >
          {axisTimes(points).map((time) => (
            <Text key={time} variant="caption" tone="muted">
              {isolate(formatAxis(time))}
            </Text>
          ))}
        </div>
      )}
    </div>
  );
}
