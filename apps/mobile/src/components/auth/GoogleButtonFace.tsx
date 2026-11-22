import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useGlass } from '@/theme/glass';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, size, space } from '@/theme/tokens';

import { GoogleMark } from './GoogleMark';

type Props = {
  label: string;
  busy?: boolean;
  hovered?: boolean;
  pressed?: boolean;
  disabled?: boolean;
};

/**
 * A aparência do "Continuar com o Google", igual na web e no celular: botão claro da altura
 * dos outros, borda fina, o "G" oficial (sem recolorir) e o texto padrão do Google. No escuro,
 * o fundo grafite que o próprio Google recomenda.
 */
export function GoogleButtonFace({ label, busy = false, hovered = false, pressed = false, disabled = false }: Props) {
  const { c, e, scheme } = useTheme();
  const dark = scheme === 'dark';
  const ink = dark ? '#E3E3E3' : c.text;
  const glassy = useGlass();
  const bg = dark ? (hovered || pressed ? '#1F1F21' : '#131314') : hovered || pressed ? c.surfaceMuted : c.surface;
  return (
    <View
      style={[
        styles.face,
        {
          backgroundColor: bg,
          borderColor: dark ? '#3C4043' : c.borderStrong,
          boxShadow: pressed || disabled ? undefined : e.control,
          opacity: disabled ? 0.45 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        glassy ? (hovered || pressed ? glassy.whiteButtonActive : glassy.whiteButton) : null,
      ]}>
      <View style={styles.mark}>{busy ? <ActivityIndicator size="small" color={ink} /> : <GoogleMark size={19} />}</View>
      <Text variant="button" color={ink} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  face: {
    height: size.buttonHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
    paddingHorizontal: space.xl,
  },
  mark: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
});
