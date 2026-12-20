import { type Layout } from '@mini/contracts';
import { Switch, Text } from '@sarwa/ui';
import { Field } from '../fields/Field';
import type { SectionEditorProps } from './types';

export function LayoutFields({ section, onChange }: SectionEditorProps) {
  const layout = section.layout ?? {};
  return (
    <>
      {(['compact', 'medium', 'expanded'] as const).map((size) => {
        const current = layout[size] ?? {};
        const update = (value: NonNullable<Layout[typeof size]>) =>
          onChange({ ...section, layout: { ...layout, [size]: { ...current, ...value } } });
        return (
          <div className="cms-editor-layout-group" key={size}>
            <Text variant="titleMd" heading={3}>
              {size[0]?.toUpperCase() + size.slice(1)}
            </Text>
            <div className="cms-localized-fields">
              <Field
                label={`${size} columns`}
                value={current.columns === undefined ? 'carousel' : String(current.columns)}
                onChange={(value) =>
                  update({ columns: value === 'carousel' ? undefined : Number(value) })
                }
              >
                <option value="carousel">Carousel</option>
                {[1, 2, 3, 4].map((columns) => (
                  <option key={columns} value={columns}>
                    {columns} column{columns > 1 ? 's' : ''}
                  </option>
                ))}
              </Field>
              <Field
                label={`${size} width`}
                value={current.width ?? 'full'}
                onChange={(width) => update({ width: width as 'full' | 'half' | 'third' })}
              >
                <option value="full">Full</option>
                <option value="half">Half</option>
                <option value="third">Third</option>
              </Field>
            </div>
            <div className="cms-editor-switch-row">
              <span>Visible</span>
              <Switch
                accessibilityLabel={`${size} visible`}
                value={!current.hidden}
                onChange={(visible) => update({ hidden: !visible })}
              />
            </div>
          </div>
        );
      })}
    </>
  );
}
