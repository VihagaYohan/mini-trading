import { EmptyRoute } from '@/components/empty-route';
import { SCREEN_EDGES } from '@/shell/edges';
import { useAppI18n } from '@/providers/i18n';

export default function WatchlistRoute() {
  const { t } = useAppI18n();
  return (
    <EmptyRoute title={t('nav.watchlist')} body={t('common.comingSoon')} edges={SCREEN_EDGES} />
  );
}
