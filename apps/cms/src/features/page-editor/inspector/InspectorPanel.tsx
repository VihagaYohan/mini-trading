import type { PageSummary, Section } from '@mini/contracts';
import { Text } from '@sarwa/ui';
import { useState } from 'react';
import { widgetIcon, widgetLabel } from '../model';
import { Content } from './tabs/ContentTab';
import { Data } from './tabs/DataTab';
import { Actions } from './tabs/ActionsTab';
import { LayoutFields } from './tabs/LayoutTab';
import { VisibilityFields } from './tabs/VisibilityTab';

const tabs = ['Content', 'Data', 'Actions', 'Layout', 'Visibility'] as const;
export function InspectorPanel({
  section,
  onChange,
  pages,
  issues,
}: {
  section: Section | null;
  onChange: (section: Section) => void;
  pages: readonly PageSummary[];
  issues: readonly string[];
}) {
  const [tab, setTab] = useState<(typeof tabs)[number]>('Content');
  if (!section)
    return (
      <aside className="cms-editor-inspector">
        <Text variant="titleMd" heading={2}>
          Inspector
        </Text>
        <Text tone="muted">Select a section to edit its configuration.</Text>
      </aside>
    );
  const Icon = widgetIcon(section.widget);
  return (
    <aside className="cms-editor-inspector" aria-label="Section inspector">
      <div className="cms-editor-panel-title">
        <Icon size={20} aria-hidden="true" />
        <Text variant="titleMd" heading={2}>
          {widgetLabel(section.widget)}
        </Text>
      </div>
      <div
        className="cms-editor-tabs"
        role="tablist"
        aria-label="Section settings"
        onKeyDown={(event) => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          const index = tabs.indexOf(tab);
          const next =
            event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? tabs.length - 1
                : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
          const target = tabs[next]!;
          setTab(target);
          document.getElementById(`cms-tab-${target}`)?.focus();
        }}
      >
        {tabs.map((item) => (
          <button
            type="button"
            role="tab"
            id={`cms-tab-${item}`}
            aria-controls="cms-inspector-panel"
            aria-selected={item === tab}
            tabIndex={item === tab ? 0 : -1}
            key={item}
            onClick={() => setTab(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <div
        className="cms-inspector-fields"
        role="tabpanel"
        id="cms-inspector-panel"
        aria-labelledby={`cms-tab-${tab}`}
      >
        {tab === 'Content' && <Content section={section} onChange={onChange} />}
        {tab === 'Data' && <Data section={section} onChange={onChange} />}
        {tab === 'Actions' && (
          <Actions key={section.id} section={section} onChange={onChange} pages={pages} />
        )}
        {tab === 'Layout' && <LayoutFields section={section} onChange={onChange} />}
        {tab === 'Visibility' && <VisibilityFields section={section} onChange={onChange} />}
        {issues.length > 0 && (
          <div className="cms-editor-validation" role="alert">
            {issues.map((issue) => (
              <p key={issue}>{issue}</p>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
