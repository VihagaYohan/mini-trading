import { widgetSchemas, type WidgetName } from '@mini/contracts';
import { Button, Input, Skeleton } from '@sarwa/ui';
import { useQuery } from '@tanstack/react-query';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { CmsApi } from '@/api/client';
import { widgetLabel } from '../model';

export function EditorLoading() {
  return (
    <div
      className="cms-editor__layout cms-editor-loading"
      role="status"
      aria-label="Loading editor"
    >
      <div className="cms-editor-outline">
        <Skeleton width="70%" />
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} height={44} />
        ))}
      </div>
      <div className="cms-editor-preview">
        <div className="cms-editor-preview-stage">
          <div className="cms-editor-device cms-editor-device--phone">
            <Skeleton height={32} />
            <Skeleton height={162} />
            <Skeleton height={32} />
            <Skeleton height={104} />
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} height={54} />
            ))}
          </div>
        </div>
      </div>
      <div className="cms-editor-inspector">
        <Skeleton width="50%" />
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} height={62} />
        ))}
      </div>
    </div>
  );
}

export function EditorIconButton({
  label,
  icon: Icon,
  onClick,
  disabled,
  danger,
}: {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      className={`cms-editor-icon${danger ? ' cms-editor-icon--danger' : ''}`}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon size={17} aria-hidden="true" />
    </button>
  );
}

export function StudioDialog({
  title,
  children,
  onClose,
  busy = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const element = ref.current;
    element?.showModal();
    return () => {
      element?.close();
    };
  }, []);
  return (
    <dialog
      className="cms-studio-dialog"
      ref={ref}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <h2 id={id}>{title}</h2>
      {children}
    </dialog>
  );
}

export function DialogActions({ children }: { children: ReactNode }) {
  return <div className="cms-editor-dialog-actions">{children}</div>;
}

export function WidgetLibrary({
  api,
  onAdd,
  onClose,
}: {
  api: CmsApi;
  onAdd: (widget: WidgetName) => void;
  onClose: () => void;
}) {
  const registry = useQuery({ queryKey: ['cms-widgets'], queryFn: api.widgets });
  const [search, setSearch] = useState('');
  const matches = registry.data?.filter(
    (widget) =>
      widget.name in widgetSchemas &&
      widget.version === 1 &&
      `${widgetLabel(widget.name)} ${widget.name}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <StudioDialog title="Add section" onClose={onClose}>
      <p>Search the widget registry by name.</p>
      <Input
        label="Search widgets"
        hideLabel
        value={search}
        onChange={setSearch}
        placeholder="Search widgets"
        type="search"
      />
      <div className="cms-editor-dialog-list">
        {registry.isPending ? (
          <Skeleton height={70} />
        ) : registry.isError ? (
          <>
            <p role="alert">Could not load widget library.</p>
            <Button label="Retry" onPress={() => void registry.refetch()} />
          </>
        ) : matches?.length ? (
          matches.map((widget) => (
            <button
              key={widget.name}
              type="button"
              onClick={() => onAdd(widget.name as WidgetName)}
            >
              <strong>
                {widgetLabel(widget.name)} · v{widget.version}.0
              </strong>
              <span>
                {widget.description} · {widget.supportedApps.join(' / ')}
              </span>
            </button>
          ))
        ) : (
          <p>No matching widgets.</p>
        )}
      </div>
      <DialogActions>
        <Button label="Cancel" variant="ghost" onPress={onClose} />
      </DialogActions>
    </StudioDialog>
  );
}
