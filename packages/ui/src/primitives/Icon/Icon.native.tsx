import {
  ArrowDownUp,
  ArrowLeft,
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
  House,
  Info,
  Languages,
  Leaf,
  ListFilter,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  SearchX,
  Settings,
  Star,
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
  back: ArrowLeft,
  bell: Bell,
  chart: ChartLine,
  check: Check,
  clock: Clock,
  close: X,
  cloud: Cloud,
  cloudOff: CloudOff,
  error: CircleAlert,
  filter: ListFilter,
  forward: ChevronRight,
  home: House,
  info: Info,
  language: Languages,
  leaf: Leaf,
  markets: ChartNoAxesCombined,
  noResults: SearchX,
  plus: Plus,
  refresh: RefreshCw,
  search: Search,
  settings: Settings,
  signOut: LogOut,
  sort: ArrowDownUp,
  star: Star,
  success: CircleCheck,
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
