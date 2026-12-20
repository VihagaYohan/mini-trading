import { type Visibility } from '@mini/contracts';
import { Input, Text } from '@sarwa/ui';
import { Field } from '../fields/Field';
import type { SectionEditorProps } from './types';

export function VisibilityFields({ section, onChange }: SectionEditorProps) {
  const visibility = section.visibility ?? {};
  const update = (values: Visibility) =>
    onChange({ ...section, visibility: { ...visibility, ...values } });
  return (
    <>
      <Field
        label="Audience"
        value={visibility.audience ?? 'all'}
        onChange={(value) =>
          update({ audience: value === 'all' ? undefined : (value as Visibility['audience']) })
        }
      >
        <option value="all">Everyone</option>
        <option value="guests">Guests only</option>
        <option value="signedIn">Signed-in users</option>
      </Field>
      <Field
        label="Locale"
        value={visibility.locales?.length === 1 ? visibility.locales[0]! : 'all'}
        onChange={(value) =>
          update({ locales: value === 'all' ? undefined : [value as 'en' | 'ar'] })
        }
      >
        <option value="all">All languages</option>
        <option value="en">English</option>
        <option value="ar">Arabic</option>
      </Field>
      <Input
        label="Feature flag"
        value={visibility.flag ?? ''}
        onChange={(flag) => update({ flag: flag || undefined })}
        placeholder="Optional flag key"
      />
      <Text variant="caption" tone="muted">
        Flagged sections are hidden unless the trading app enables the flag.
      </Text>
    </>
  );
}
