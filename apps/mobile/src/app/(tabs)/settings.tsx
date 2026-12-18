import { EmptyRoute } from '@/components/empty-route';
import { useAppI18n } from '@/providers/i18n';

export default function SettingsRoute() {
  const { t } = useAppI18n();
  return <EmptyRoute title={t('nav.settings')} body={t('common.comingSoon')} />;
}
