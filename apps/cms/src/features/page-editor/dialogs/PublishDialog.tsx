import type { PageContent } from '@mini/contracts';
import { Button, Input } from '@sarwa/ui';

import { DialogActions, StudioDialog } from '../components/EditorPrimitives';
import { sectionChanges } from '../model';

export interface ReleaseIssue {
  path: readonly PropertyKey[];
  message: string;
}

/** Publish with a release note, or the list of what blocks it. */
export function PublishDialog({
  draft,
  published,
  canPublish,
  issues,
  note,
  onNoteChange,
  busy,
  problem,
  onPublish,
  onClose,
}: {
  draft: PageContent;
  published: Parameters<typeof sectionChanges>[1];
  canPublish: boolean;
  issues: readonly ReleaseIssue[];
  note: string;
  onNoteChange: (note: string) => void;
  busy: boolean;
  problem: string;
  onPublish: () => void;
  onClose: () => void;
}) {
  const changes = sectionChanges(draft, published);
  return (
    <StudioDialog
      title={
        canPublish
          ? `Publish ${draft.kind === 'home' ? 'Home' : draft.title.en}`
          : 'Publish blocked'
      }
      onClose={onClose}
      busy={busy}
    >
      {canPublish ? (
        <>
          <p>{`${changes.edited} sections edited, ${changes.added} added and ${changes.removed} removed.`}</p>
          <div className="cms-editor-dialog-check">
            <strong>Validation passed</strong>
            <p>Widget configuration and translations are valid.</p>
          </div>
          <Input
            label="Release note · Required"
            value={note}
            onChange={onNoteChange}
            required
            maxLength={500}
          />
          <DialogActions>
            <Button label="Cancel" variant="ghost" disabled={busy} onPress={onClose} />
            <Button label="Publish" loading={busy} disabled={!note.trim()} onPress={onPublish} />
          </DialogActions>
        </>
      ) : (
        <>
          <p>Fix the following issues before publishing.</p>
          <div className="cms-editor-validation">
            {issues.map((issue, index) => (
              <p key={index}>
                {issue.path.map(String).join('.')} · {issue.message}
              </p>
            ))}
          </div>
          <DialogActions>
            <Button label="Close" onPress={onClose} />
          </DialogActions>
        </>
      )}
      {problem && <p role="alert">{problem}</p>}
    </StudioDialog>
  );
}
