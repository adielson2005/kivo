import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { usePreferences } from '@/store/preferences';

const enabled = () => Platform.OS !== 'web' && usePreferences.getState().haptics;

/** Retorno tátil discreto. Silencioso na web e quando desativado. */
export const haptic = {
  tap() {
    if (enabled()) void Haptics.selectionAsync();
  },
  success() {
    if (enabled()) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  },
  error() {
    if (enabled()) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  },
};
