import { reloadAsync } from 'expo-updates';
import { DevSettings, I18nManager } from 'react-native';

/**
 * React Native fixes the layout direction at launch, from the device language. When the app's own
 * language differs (chosen in Settings, or stored from an earlier launch), set the direction and
 * reload once, so Arabic always comes with a mirrored layout and English never does.
 * Returns true when a reload is on its way: render nothing until then.
 */
export function syncLayoutDirection(locale: string): boolean {
  const rtl = locale === 'ar';
  if (I18nManager.isRTL === rtl) return false;
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
  if (__DEV__) DevSettings.reload();
  else void reloadAsync();
  return true;
}
