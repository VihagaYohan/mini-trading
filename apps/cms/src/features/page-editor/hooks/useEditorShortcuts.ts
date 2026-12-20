import { useEffect } from 'react';

/** ⌘S / Ctrl+S saves, ⌘↵ / Ctrl+Enter opens publish. Off while a dialog is open or a request runs. */
export function useEditorShortcuts({
  enabled,
  onSave,
  onPublish,
}: {
  enabled: boolean;
  onSave: () => void;
  onPublish: () => void;
}) {
  useEffect(() => {
    if (!enabled) return undefined;
    const keyboard = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return;
      if (event.key.toLowerCase() === 's') {
        event.preventDefault();
        onSave();
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        onPublish();
      }
    };
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  }, [enabled, onPublish, onSave]);
}
