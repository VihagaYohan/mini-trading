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
} from 'lucide-react-native';
import { I18nManager, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider.native';
import { toneColors } from '../../theme/tones';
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
  const { theme } = useTheme();
  const Glyph = ICONS[name];
  const mirrored = I18nManager.isRTL && MIRRORED.has(name);
  return (
    <View
      testID={testID}
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityElementsHidden={!accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}
      style={mirrored && { transform: [{ scaleX: -1 }] }}
    >
      <Glyph size={iconSizes[size]} color={theme.color[toneColors[tone]]} />
    </View>
  );
}
