import { useEffect } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Reads a message aloud when it appears or changes. Only for iOS, which has no live regions; on
 * Android, `accessibilityLiveRegion` does it. A new `occasion` repeats the same message.
 */
export function useAnnounce(message: string | undefined, occasion?: unknown) {
  useEffect(() => {
    if (message && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(message);
  }, [message, occasion]);
}
