import { useFlag } from '@mini/core/flags';

import { EmptyRoute } from '@/components/empty-route';
import { useAppI18n } from '@/providers/i18n';
import { CmsHomeScreen } from '@/app/CmsHomeScreen';

export default function HomeRoute() {
  const { t } = useAppI18n();
  const fallback = <EmptyRoute title={t('nav.home')} body={t('common.comingSoon')} />;
  return useFlag('cms-home') ? <CmsHomeScreen fallback={fallback} /> : fallback;
}
