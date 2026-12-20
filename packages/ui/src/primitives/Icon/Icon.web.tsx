import {
  ArrowDown,
  ArrowDownUp,
  ArrowLeft,
  ArrowUp,
  Bell,
  ChartLine,
  ChartNoAxesCombined,
  Check,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Clock,
  Cloud,
  CloudOff,
  Copy,
  House,
  Info,
  ChevronDown,
  Languages,
  Leaf,
  ListFilter,
  LogOut,
  Monitor,
  Moon,
  Plus,
  RefreshCw,
  Search,
  SearchX,
  Settings,
  Smartphone,
  Star,
  Sun,
  Tablet,
  Trash2,
  TriangleAlert,
  User,
  WifiOff,
  X,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '../../internal/shadcn';
import { toneClasses } from '../../theme/tones';
import { iconSizes, type IconName, type IconProps } from './Icon.types';

const MIRRORED = new Set<IconName>(['back', 'forward', 'signOut']);

const ICONS: Record<IconName, LucideIcon> = {
  arrowDown: ArrowDown,
  arrowUp: ArrowUp,
  back: ArrowLeft,
  bell: Bell,
  chart: ChartLine,
  chevronDown: ChevronDown,
  check: Check,
  clock: Clock,
  close: X,
  cloud: Cloud,
  cloudOff: CloudOff,
  copy: Copy,
  error: CircleAlert,
  filter: ListFilter,
  forward: ChevronRight,
  home: House,
  info: Info,
  language: Languages,
  leaf: Leaf,
  markets: ChartNoAxesCombined,
  moon: Moon,
  monitor: Monitor,
  noResults: SearchX,
  plus: Plus,
  refresh: RefreshCw,
  search: Search,
  settings: Settings,
  signOut: LogOut,
  smartphone: Smartphone,
  sort: ArrowDownUp,
  star: Star,
  success: CircleCheck,
  sun: Sun,
  tablet: Tablet,
  trash: Trash2,
  user: User,
  warning: TriangleAlert,
  wifiOff: WifiOff,
};

export function Icon({
  name,
  size = 'md',
  tone = 'primary',
  accessibilityLabel,
  testID,
}: IconProps) {
  const Glyph = ICONS[name];
  return (
    <Glyph
      size={iconSizes[size]}
      role={accessibilityLabel ? 'img' : undefined}
      aria-label={accessibilityLabel}
      aria-hidden={accessibilityLabel ? undefined : true}
      data-testid={testID}
      className={cn(
        'ui:shrink-0',
        toneClasses[tone],
        MIRRORED.has(name) &&
          // Not `rtl:`, which also turns icons in an English preview on an Arabic page.
          'ui:[&:dir(rtl)]:-scale-x-100',
      )}
    />
  );
}
