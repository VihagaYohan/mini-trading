import { useId, useRef } from 'react';
import { cn } from '../../internal/shadcn';
import { Press } from '../../internal/Press';
import { textStyles } from '../../theme/typography';
import { Icon } from '../Icon';
import { Text } from '../Text';
import type { InputProps } from './Input.types';

const AUTOFILL = {
  text: 'off',
  search: 'off',
  email: 'email',
  number: 'off',
  password: 'current-password',
} as const;

export function Input({
  label,
  hideLabel,
  value,
  onChange,
  onSubmit,
  type = 'text',
  placeholder,
  hint,
  error,
  icon = type === 'search' ? 'search' : undefined,
  disabled,
  required,
  maxLength,
  ltr = type === 'email' || type === 'number' || type === 'password',
  clearLabel,
  testID,
}: InputProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const message = error ?? hint;

  return (
    <div className="ui:flex ui:min-w-0 ui:flex-col ui:gap-1">
      <label htmlFor={id} className={cn(hideLabel && 'ui:sr-only')}>
        <Text variant="label" weight="medium" tone="secondary">
          {label}
        </Text>
      </label>
      <div
        className={cn(
          'ui:box-border ui:flex ui:min-h-12 ui:items-center ui:gap-2 ui:rounded-md ui:border ui:px-3',
          // The ring adds to the border, so that the focus does not depend on a colour alone.
          'ui:focus-within:ring-2',
          error
            ? 'ui:border-status-danger ui:focus-within:ring-status-danger'
            : 'ui:border-border-strong ui:focus-within:border-border-focus ui:focus-within:ring-border-focus',
          disabled ? 'ui:bg-border-subtle' : 'ui:bg-bg-surface',
        )}
      >
        {icon && <Icon name={icon} tone="muted" />}
        <input
          ref={input}
          id={id}
          data-testid={testID}
          // `type=number` drops what it cannot read and changes the value on scroll.
          type={type === 'number' ? 'text' : type}
          inputMode={type === 'number' ? 'decimal' : undefined}
          autoComplete={AUTOFILL[type]}
          dir={ltr ? 'ltr' : undefined}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          maxLength={maxLength}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? `${id}-message` : undefined}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            // While composing, Enter picks a suggestion.
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) onSubmit?.();
          }}
          style={{ lineHeight: textStyles.bodyMd.lineHeight }}
          className={cn(
            'ui:m-0 ui:min-h-11 ui:min-w-0 ui:flex-1 ui:appearance-none ui:border-0 ui:bg-transparent ui:p-0 ui:text-start ui:font-body ui:text-body-md ui:text-text-primary ui:outline-none ui:placeholder:text-text-muted ui:placeholder:opacity-100 ui:disabled:cursor-not-allowed ui:disabled:text-text-muted',
            // The browser's own clear button would come on top of ours.
            'ui:[&::-webkit-search-cancel-button]:hidden',
            // Numbers read left to right, but the field still starts where the page starts.
            ltr && 'ui:[:dir(rtl)>&]:text-right',
          )}
        />
        {clearLabel && value !== '' && !disabled && (
          <Press
            label={clearLabel}
            onPress={() => {
              onChange('');
              input.current?.focus();
            }}
            className="ui:-me-3 ui:flex ui:size-11 ui:shrink-0 ui:items-center ui:justify-center ui:rounded-md ui:border-0 ui:bg-transparent ui:p-0"
          >
            <Icon name="close" tone="muted" />
          </Press>
        )}
      </div>
      {/* Always there: screen readers only announce changes inside of a live region. */}
      <div id={`${id}-message`} aria-live="polite">
        {message && (
          <Text variant="caption" tone={error ? 'danger' : 'muted'}>
            {message}
          </Text>
        )}
      </div>
    </div>
  );
}
