import {
  ChartLine,
  GalleryHorizontal,
  Grip,
  Megaphone,
  Minus,
  PanelsTopLeft,
  Space,
  Star,
  TrendingUp,
  Type,
  type LucideIcon,
} from 'lucide-react';
import type { WidgetName } from '@mini/contracts';

const labels: Record<WidgetName, [string, string, LucideIcon]> = {
  heroBanner: ['Hero banner', 'البانر الرئيسي', PanelsTopLeft],
  promoCard: ['Promo card', 'بطاقة ترويجية', Megaphone],
  richText: ['Rich text', 'نص منسق', Type],
  sectionHeader: ['Section header', 'عنوان القسم', Type],
  divider: ['Divider', 'فاصل', Minus],
  spacer: ['Spacer', 'مسافة', Space],
  stockCarousel: ['Featured stocks', 'أسهم مختارة', GalleryHorizontal],
  marketMovers: ['Top movers', 'الأكثر تحركًا', TrendingUp],
  watchlistSummary: ['Your watchlist', 'قائمة المتابعة', Star],
  marketSummary: ['Market summary', 'ملخص السوق', ChartLine],
  stockHeader: ['Stock header', 'عنوان السهم', PanelsTopLeft],
  keyStats: ['Key statistics', 'الإحصاءات الرئيسية', Grip],
  priceChart: ['Price chart', 'مخطط السعر', ChartLine],
};

export function widgetLabel(widget: string) {
  return labels[widget as WidgetName]?.[0] ?? widget;
}

export function widgetIcon(widget: WidgetName) {
  return labels[widget][2];
}

export function widgetLabels() {
  return labels;
}
