import { LoaderCircle } from 'lucide-react';
import { cn } from '../../internal/shadcn';
import { Press } from '../../internal/Press';
import { GOOGLE, type GoogleSignInButtonProps } from './GoogleSignInButton.types';

export function GoogleSignInButton({
  label,
  onPress,
  loading,
  disabled,
  testID,
}: GoogleSignInButtonProps) {
  return (
    <span
      className={cn('ui:flex ui:rounded-full', disabled && 'ui:opacity-50')}
      // The border is a shadow, so that the focus ring of the button stays outside of it.
      style={{
        background: GOOGLE.background,
        color: GOOGLE.text,
        boxShadow: `inset 0 0 0 1px ${GOOGLE.border}`,
      }}
    >
      <Press
        testID={testID}
        onPress={onPress}
        busy={loading}
        disabled={disabled}
        className="ui:flex ui:min-h-12 ui:flex-1 ui:items-center ui:justify-center ui:gap-3 ui:rounded-full ui:border-0 ui:bg-transparent ui:px-4 ui:text-label ui:text-inherit"
      >
        {loading ? (
          <LoaderCircle
            aria-hidden="true"
            size={20}
            className="ui:animate-spin ui:motion-reduce:animate-none"
          />
        ) : (
          <svg aria-hidden="true" viewBox="0 0 48 48" width={20} height={20}>
            {GOOGLE.logo.map((path) => (
              <path key={path.fill} {...path} />
            ))}
          </svg>
        )}
        <span style={{ fontWeight: 500 }}>{label}</span>
      </Press>
    </span>
  );
}
