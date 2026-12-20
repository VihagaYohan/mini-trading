import type { CmsApi } from '@/api/client';
import { PageEditorFeature } from './PageEditorFeature';
import type { EditorLeaveGuard } from './hooks/useEditorLeaveGuard';

export function PageEditorPage({
  slug,
  api,
  header,
  leaveGuard,
  onBack,
}: {
  slug: string;
  api: CmsApi;
  header: HTMLDivElement | null;
  leaveGuard: EditorLeaveGuard;
  onBack: () => void;
}) {
  return (
    <PageEditorFeature
      slug={slug}
      api={api}
      header={header}
      leaveGuard={leaveGuard}
      onBack={onBack}
    />
  );
}
