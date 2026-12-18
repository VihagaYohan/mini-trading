import { EmptyRoute } from '@/components/empty-route';
import { useAppI18n } from '@/providers/i18n';

export default function HomeRoute() {
  const { t } = useAppI18n();
  return <EmptyRoute title={t('nav.home')} body={t('common.comingSoon')} />;
}
