import { useFlag } from '@mini/core/flags';

import { EmptyRoute } from '@/components/empty-route';
import { SCREEN_EDGES } from '@/shell/edges';
import { useAppI18n } from '@/providers/i18n';
import { CmsPageScreen } from '@/cms/CmsPageScreen';

export default function HomeRoute() {
  const { t } = useAppI18n();
  const fallback = (
    <EmptyRoute title={t('nav.home')} body={t('common.comingSoon')} edges={SCREEN_EDGES} />
  );
  return useFlag('cms-home') ? <CmsPageScreen slug="home" fallback={fallback} /> : fallback;
}
