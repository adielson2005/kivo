import type { PressableStateCallbackType } from 'react-native';

/**
 * No navegador, o React Native Web inclui `hovered` no estado do Pressable,
 * mas os tipos do React Native não declaram o campo. No celular é sempre false.
 */
export function isHovered(state: PressableStateCallbackType): boolean {
  return Boolean((state as PressableStateCallbackType & { hovered?: boolean }).hovered);
}
