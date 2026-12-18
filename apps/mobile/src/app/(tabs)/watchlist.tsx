import { EmptyRoute } from '@/components/empty-route';
import { useAppI18n } from '@/providers/i18n';

export default function WatchlistRoute() {
  const { t } = useAppI18n();
  return <EmptyRoute title={t('nav.watchlist')} body={t('common.comingSoon')} />;
}
