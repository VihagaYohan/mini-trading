import { EmptyState } from '../EmptyState';
import { SPLIT_LIST_WIDTH, type SplitViewProps } from './SplitView.types';

/** Two named regions. The list keeps its width; the detail takes the rest and scrolls by itself. */
export function SplitView({ list, detail, empty, listLabel, detailLabel, testID }: SplitViewProps) {
  return (
    <div data-testid={testID} className="ui:box-border ui:flex ui:h-full ui:min-h-0 ui:w-full">
      <section
        aria-label={listLabel}
        className="ui:box-border ui:h-full ui:shrink-0 ui:overflow-y-auto ui:border-e ui:border-border-subtle"
        style={{ width: SPLIT_LIST_WIDTH, maxWidth: '45%' }}
      >
        {list}
      </section>
      <section
        aria-label={detailLabel}
        className="ui:box-border ui:h-full ui:min-w-0 ui:flex-1 ui:overflow-y-auto ui:bg-bg-surface"
      >
        {detail ?? (
          <EmptyState icon="markets" layout="page" title={empty.title} body={empty.body} />
        )}
      </section>
    </div>
  );
}
