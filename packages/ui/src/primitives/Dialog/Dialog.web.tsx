import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { Icon } from '../Icon';
import { IconButton } from '../IconButton';
import { Text } from '../Text';
import type { DialogProps } from './Dialog.types';

export function Dialog({ open, ...props }: DialogProps) {
  return open ? <OpenDialog {...props} /> : null;
}

/**
 * The browser's own dialog. It keeps the focus inside, gives it back when it closes, and lies above
 * everything without leaving its place in the page, so it has the theme and direction around it.
 */
function OpenDialog({
  onClose,
  closeLabel,
  title,
  icon,
  children,
  actions,
  testID,
}: Omit<DialogProps, 'open'>) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  const leaving = useRef(false);

  useLayoutEffect(() => {
    const element = dialog.current;
    leaving.current = false;
    element?.showModal();
    return () => {
      leaving.current = true;
      // Closing, not only removing, returns the focus.
      element?.close();
    };
  }, []);

  useEffect(() => {
    // The page behind would scroll along.
    const { style } = document.documentElement;
    const before = style.overflow;
    style.overflow = 'hidden';
    return () => {
      style.overflow = before;
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      data-testid={testID}
      aria-labelledby={`${id}-title`}
      onCancel={(event) => {
        // Also comes from a file field inside, when its window is cancelled.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      onClose={(event) => {
        // Some browsers close it on a second Escape, whatever the page says.
        if (event.target !== event.currentTarget) return;
        if (leaving.current || event.currentTarget.open) return;
        onClose();
        // The app may say no, for example while it saves. Then show it again.
        setTimeout(() => {
          const element = dialog.current;
          if (element && !leaving.current && !element.open) element.showModal();
        });
      }}
      // Only a press that starts and ends outside: selecting text may end there by accident.
      onPointerDown={(event) => {
        pressedOutside.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (pressedOutside.current && event.target === event.currentTarget) onClose();
      }}
      className="ui:m-0 ui:mt-auto ui:box-border ui:max-h-[85dvh] ui:w-full ui:max-w-full ui:overflow-hidden ui:rounded-t-lg ui:border-0 ui:bg-bg-surface-raised ui:p-0 ui:backdrop:bg-bg-overlay ui:min-[600px]:m-auto ui:min-[600px]:max-w-[462px] ui:min-[600px]:rounded-lg"
    >
      {/* Covers the whole dialog, so a press on the dialog itself is one outside of it. */}
      <div className="ui:max-h-[85dvh] ui:overflow-y-auto ui:overscroll-contain">
        {/* Not the same element: content would shrink and be cut off instead of scroll. */}
        <div className="ui:box-border ui:flex ui:flex-col ui:gap-4 ui:p-6">
          <div className="ui:flex ui:items-start ui:gap-3">
            {icon && (
              <span className="ui:flex ui:min-h-11 ui:items-center">
                <Icon name={icon} size="lg" tone="brand" />
              </span>
            )}
            <span className="ui:flex ui:min-h-11 ui:min-w-0 ui:flex-1 ui:items-center">
              <Text id={`${id}-title`} variant="titleMd" heading={2}>
                {title}
              </Text>
            </span>
            <IconButton icon="close" accessibilityLabel={closeLabel} onPress={onClose} />
          </div>
          {children}
          {actions && (
            <div className="ui:flex ui:flex-col ui:gap-3 ui:min-[600px]:flex-row ui:min-[600px]:flex-wrap">
              {actions}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
