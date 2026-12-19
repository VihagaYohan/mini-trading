import { useEffect, type RefObject } from 'react';

export type EditorLeaveGuard = RefObject<((proceed: () => void) => void) | null>;

export function useEditorLeaveGuard({
  guard,
  dirty,
  busy,
  onBlocked,
}: {
  guard: EditorLeaveGuard;
  dirty: boolean;
  busy: boolean;
  onBlocked: (proceed: () => void) => void;
}) {
  useEffect(() => {
    guard.current = (proceed) => {
      if (!dirty && !busy) proceed();
      else onBlocked(proceed);
    };
    return () => {
      guard.current = null;
    };
  }, [busy, dirty, guard, onBlocked]);
}
