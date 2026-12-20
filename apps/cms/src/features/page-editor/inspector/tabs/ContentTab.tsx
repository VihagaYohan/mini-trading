import { widgetSchemas, type Section, type LocalizedText } from '@mini/contracts';
import { Input, Switch, Text } from '@sarwa/ui';
import { Field, LocalizedField } from '../fields/Field';
import type { SectionEditorProps } from './types';

export function Content({ section, onChange }: SectionEditorProps) {
  const fields = widgetSchemas[section.widget][1].shape.props.shape;
  const props = section.props as Record<string, unknown>;
  const set = (key: string, value: unknown) =>
    onChange({ ...section, props: { ...props, [key]: value } } as Section);
  const image = 'image' in section.props ? section.props.image : undefined;
  return (
    <>
      {(['title', 'ctaLabel', 'body', 'markdown'] as const)
        .filter((key) => key in fields)
        .map((key) => (
          <LocalizedField
            key={key}
            label={
              {
                title: 'Title',
                ctaLabel: 'Button label',
                body: 'Description',
                markdown: 'Markdown',
              }[key]
            }
            value={props[key] as LocalizedText | undefined}
            onChange={(value) => set(key, value)}
            optional={
              key !== 'markdown' &&
              (key !== 'title' ||
                [
                  'stockCarousel',
                  'marketMovers',
                  'watchlistSummary',
                  'marketSummary',
                  'keyStats',
                ].includes(section.widget))
            }
            multiline={key === 'body' || key === 'markdown'}
          />
        ))}
      {section.widget === 'heroBanner' && (
        <>
          <hr />
          <Field label="Background" value="forest" onChange={() => undefined} disabled>
            <option value="forest">Forest green</option>
          </Field>
        </>
      )}
      {section.widget === 'promoCard' && (
        <Field
          label="Background"
          value={section.props.tone}
          onChange={(value) => set('tone', value)}
        >
          <option value="neutral">Neutral</option>
          <option value="brand">Forest green</option>
          <option value="accent">Accent</option>
        </Field>
      )}
      {'image' in fields && (
        <>
          <div className="cms-editor-switch-row">
            <span>Show image</span>
            <Switch
              accessibilityLabel="Show image"
              value={Boolean(image)}
              onChange={(enabled) =>
                set('image', enabled ? { url: '', alt: { en: '', ar: '' } } : undefined)
              }
            />
          </div>
          {image && (
            <>
              <Input
                label="Image URL"
                value={image.url}
                onChange={(url) => set('image', { ...image, url })}
                ltr
              />
              <LocalizedField
                label="Image description"
                value={image.alt}
                onChange={(alt) => set('image', { ...image, alt })}
              />
            </>
          )}
          <hr />
          <Text variant="caption" tone="muted">
            The banner inherits the current language and theme from the app.
          </Text>
        </>
      )}
      {section.widget === 'spacer' && (
        <Field label="Size" value={section.props.size} onChange={(value) => set('size', value)}>
          <option value="sm">Small</option>
          <option value="md">Medium</option>
          <option value="lg">Large</option>
        </Field>
      )}
      {Object.keys(fields).length === 0 && (
        <Text tone="muted">This widget has no content fields.</Text>
      )}
    </>
  );
}
