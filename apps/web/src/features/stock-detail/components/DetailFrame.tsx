import { IconButton } from '@sarwa/ui';
import type { ReactNode } from 'react';

import { useAppI18n } from '@/providers/i18n';

/** The page around the stock on phones and tablets, with a back button where there is no sidebar. */
export function DetailFrame({
  children,
  onBack,
  showBack,
}: {
  children: ReactNode;
  onBack: () => void;
  showBack: boolean;
}) {
  const { t } = useAppI18n();
  return (
    <div className="detail-page">
      {showBack && (
        <div className="detail-page__back">
          <IconButton icon="back" accessibilityLabel={t('common.back')} onPress={onBack} />
        </div>
      )}
      {children}
    </div>
  );
}
