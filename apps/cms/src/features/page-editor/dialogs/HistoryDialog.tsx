import type { PageVersion } from '@mini/contracts';
import { Button } from '@sarwa/ui';

import { DialogActions, StudioDialog } from '../components/EditorPrimitives';
import { PreviewPanel } from '../preview/PreviewPanel';

/** Published versions, with a preview of the chosen one and a way to roll back to it. */
export function HistoryDialog({
  title,
  versions,
  selected,
  onSelect,
  onRollback,
  onClose,
}: {
  title: string;
  versions: readonly PageVersion[];
  selected: PageVersion | null;
  onSelect: (version: PageVersion) => void;
  onRollback: () => void;
  onClose: () => void;
}) {
  return (
    <StudioDialog title="Version history" onClose={onClose}>
      <p>{title} · Choose a version to preview or restore.</p>
      <div className="cms-editor-dialog-list">
        {versions.length ? (
          versions.map((version) => (
            <button
              type="button"
              key={version.version}
              aria-pressed={selected?.version === version.version}
              onClick={() => onSelect(version)}
            >
              <strong>
                v{version.version} · {new Date(version.publishedAt).toLocaleString()}
              </strong>
              <span>{version.note ?? 'No release note'}</span>
            </button>
          ))
        ) : (
          <p>No published versions yet.</p>
        )}
      </div>
      {selected && (
        <div className="cms-history-preview">
          <PreviewPanel page={selected.content} selectedId={null} onSelect={() => undefined} />
        </div>
      )}
      <DialogActions>
        <Button label="Close" variant="ghost" onPress={onClose} />
        <Button label="Roll back" disabled={!selected} onPress={onRollback} />
      </DialogActions>
    </StudioDialog>
  );
}
