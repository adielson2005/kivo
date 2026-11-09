import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { isHovered } from '@/lib/interaction';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, size } from '@/theme/tokens';

type IconButtonProps = {
  icon: LucideIcon;
  /** Obrigatório: ícones sozinhos precisam de nome acessível. */
  label: string;
  onPress: () => void;
  tone?: 'plain' | 'surface' | 'hero';
  active?: boolean;
  activeColor?: string;
  testID?: string;
};

export function IconButton({
  icon: Icon,
  label,
  onPress,
  tone = 'plain',
  active = false,
  activeColor,
  testID,
}: IconButtonProps) {
  const { c } = useTheme();
  const fg = tone === 'hero' ? c.onHero : active ? (activeColor ?? c.accent) : c.text;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      hitSlop={4}
      style={(s) => [
        styles.base,
        tone === 'surface' && { backgroundColor: c.surface, borderColor: c.border, borderWidth: 1 },
        tone === 'hero' && { backgroundColor: 'rgba(255,255,255,0.08)' },
        (s.pressed || isHovered(s)) && { backgroundColor: tone === 'hero' ? 'rgba(255,255,255,0.16)' : c.surfaceMuted },
      ]}>
      <Icon size={size.icon} color={fg} strokeWidth={2.2} fill={active ? fg : 'transparent'} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: size.touch,
    height: size.touch,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
