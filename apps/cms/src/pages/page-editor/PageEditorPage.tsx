import type { CmsApi } from '@/api/client';
import { PageEditorFeature, type EditorLeaveGuard } from '@/features/page-editor';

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
