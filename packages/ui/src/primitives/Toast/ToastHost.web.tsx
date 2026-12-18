import { useRef } from 'react';
import { Press } from '../../internal/Press';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { toastIcons, type ToastHostProps } from './Toast.types';

const BUTTON =
  'ui:flex ui:min-h-11 ui:min-w-11 ui:shrink-0 ui:items-center ui:justify-center ui:rounded-md ui:border-0 ui:bg-transparent ui:px-2 ui:hover:bg-brand-primary-pressed';

export function ToastHost({ toast, onClose, closeLabel, bottomOffset = 0 }: ToastHostProps) {
  const host = useRef<HTMLDivElement>(null);
  // The pressed button goes away with the toast. Its focus must not go to the top of the page.
  const close = () => {
    host.current?.focus();
    onClose();
  };
  return (
    // Always there: screen readers only announce changes inside of a live region.
    <div
      ref={host}
      tabIndex={-1}
      role="status"
      className="ui:pointer-events-none ui:fixed ui:inset-x-0 ui:bottom-0 ui:z-50 ui:flex ui:justify-center ui:p-4 ui:outline-none"
      style={{ marginBottom: bottomOffset }}
    >
      {toast && (
        <div className="ui:pointer-events-auto ui:box-border ui:flex ui:min-h-14 ui:w-full ui:max-w-[462px] ui:items-center ui:gap-2 ui:rounded-md ui:bg-brand-primary ui:ps-4 ui:pe-1">
          <Icon name={toastIcons[toast.tone ?? 'success']} tone="onBrand" />
          <span className="ui:min-w-0 ui:flex-1 ui:py-2">
            <Text variant="label" tone="onBrand">
              {toast.message}
            </Text>
          </span>
          {toast.action && (
            <Press
              ring="insideBrand"
              className={BUTTON}
              onPress={() => {
                close();
                toast.action?.onPress();
              }}
            >
              <Text variant="label" weight="semibold" tone="onBrand">
                {toast.action.label}
              </Text>
            </Press>
          )}
          <Press ring="insideBrand" className={BUTTON} label={closeLabel} onPress={close}>
            <Icon name="close" tone="onBrand" />
          </Press>
        </div>
      )}
    </div>
  );
}
