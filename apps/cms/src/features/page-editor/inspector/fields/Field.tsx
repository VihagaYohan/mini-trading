import { type LocalizedText } from '@mini/contracts';
import { type ReactNode } from 'react';

export function Field({
  label,
  value,
  onChange,
  children,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <label className="cms-editor-field">
      {label}
      <select value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled}>
        {children}
      </select>
    </label>
  );
}
export function LocalizedField({
  label,
  value,
  onChange,
  optional,
  multiline = false,
}: {
  label: string;
  value?: LocalizedText;
  onChange: (value: LocalizedText | undefined) => void;
  optional?: boolean;
  multiline?: boolean;
}) {
  const text = value ?? { en: '', ar: '' };
  const change = (locale: 'en' | 'ar', next: string) => {
    const updated = { ...text, [locale]: next };
    onChange(optional && !updated.en && !updated.ar ? undefined : updated);
  };
  return (
    <div className={`cms-localized-fields${multiline ? ' cms-localized-fields--stacked' : ''}`}>
      {(['en', 'ar'] as const).map((locale) => (
        <label className="cms-editor-field" key={locale}>
          {label === 'Title'
            ? locale === 'en'
              ? 'English'
              : 'العربية'
            : `${label} · ${locale === 'en' ? 'English' : 'العربية'}`}
          {multiline && label === 'Markdown' ? (
            <textarea
              rows={4}
              dir={locale === 'ar' ? 'rtl' : 'ltr'}
              lang={locale}
              value={text[locale]}
              onChange={(event) => change(locale, event.target.value)}
            />
          ) : (
            <input
              dir={locale === 'ar' ? 'rtl' : 'ltr'}
              lang={locale}
              value={text[locale]}
              onChange={(event) => change(locale, event.target.value)}
            />
          )}
        </label>
      ))}
    </div>
  );
}
