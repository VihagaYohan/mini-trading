import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { Icon } from '../Icon';
import { IconButton } from '../IconButton';
import { Text } from '../Text';
import type { DialogProps } from './Dialog.types';

/**
 * The native dialog is intentionally retained for this package's existing contract.
 *
 * The content stays in place so nested previews inherit their theme and direction. The native
 * dialog still owns modal focus, browser close events, and the page scroll lock expected by the
 * cross-platform API.
 */
export function Dialog({ open, onClose, ...props }: DialogProps) {
  if (!open) return null;
  return <OpenDialog {...props} onClose={onClose} />;
}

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
      element?.close();
    };
  }, []);

  useEffect(() => {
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
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      onClose={(event) => {
        if (event.target !== event.currentTarget) return;
        if (leaving.current || event.currentTarget.open) return;
        onClose();
        setTimeout(() => {
          const element = dialog.current;
          if (element && !leaving.current && !element.open) element.showModal();
        });
      }}
      onPointerDown={(event) => {
        pressedOutside.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (pressedOutside.current && event.target === event.currentTarget) onClose();
      }}
      className="ui:m-0 ui:mt-auto ui:box-border ui:max-h-[85dvh] ui:w-full ui:max-w-full ui:overflow-hidden ui:rounded-t-lg ui:border-0 ui:bg-bg-surface-raised ui:p-0 ui:backdrop:bg-bg-overlay ui:min-[600px]:m-auto ui:min-[600px]:max-w-[462px] ui:min-[600px]:rounded-lg"
    >
      <div className="ui:max-h-[85dvh] ui:overflow-y-auto ui:overscroll-contain">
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
            <div className="ui:flex ui:flex-col ui:gap-3 ui:min-[600px]:flex-row ui:flex-wrap">
              {actions}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
