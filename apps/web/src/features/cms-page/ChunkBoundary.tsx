import { ErrorState } from '@sarwa/ui';
import { Component, type ReactNode } from 'react';

import { useAppI18n } from '@/providers/i18n';

/** The CMS chunk could not load (a new deploy under an open tab, a dropped network). */
export function ChunkFailed() {
  const { t } = useAppI18n();
  return (
    <div className="screen-frame screen-frame--narrow">
      <ErrorState
        layout="page"
        title={t('errors.generic')}
        body={t('errors.checkConnection')}
        action={{ label: t('common.retry'), onPress: () => window.location.reload() }}
      />
    </div>
  );
}

export class ChunkBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
