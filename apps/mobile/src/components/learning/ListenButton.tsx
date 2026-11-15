import { Square, Volume2 } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { Text } from '@/components/ui/Text';
import { plainText } from '@/domain/richText';
import { isHovered } from '@/lib/interaction';
import { useSpeech } from '@/lib/speech';
import type { SpeechLang } from '@/lib/voices';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Props = {
  /** Texto a ler (aceita a marcação das aulas; ela é removida antes de falar). */
  text: string;
  label?: string;
  /** Idioma do texto: muda a pronúncia; a voz é sempre a da Dora (padrão: português). */
  lang?: SpeechLang;
  /** Só o ícone (ex.: ao lado de uma palavra em outro idioma). Precisa de `accessibilityLabel`. */
  compact?: boolean;
  accessibilityLabel?: string;
  testID?: string;
};

/** "Ouvir": lê o trecho em voz alta. Tocar de novo para a leitura. */
export function ListenButton({ text, label = 'Ouvir', lang = 'pt-BR', compact = false, accessibilityLabel, testID }: Props) {
  const { c } = useTheme();
  const { speaking, toggle } = useSpeech();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={speaking ? 'Parar a leitura em voz alta' : (accessibilityLabel ?? 'Ouvir este trecho em voz alta')}
      accessibilityState={{ busy: speaking }}
      hitSlop={8}
      onPress={() => toggle(plainText(text), lang)}
      style={(s) => [
        styles.pill,
        compact && styles.compact,
        {
          borderColor: speaking ? c.primary : c.border,
          backgroundColor: speaking ? c.primarySoft : s.pressed || isHovered(s) ? c.surfaceMuted : c.surface,
        },
      ]}>
      {speaking ? <Square size={12} color={c.primary} fill={c.primary} /> : <Volume2 size={16} color={c.primary} strokeWidth={2.4} />}
      {compact ? null : (
        <Text variant="caption" color="primary">
          {speaking ? 'Parar' : label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    minHeight: 34,
    paddingHorizontal: space.md,
    borderWidth: 1,
    borderRadius: radius.full,
  },
  compact: { width: 36, minHeight: 36, paddingHorizontal: 0, justifyContent: 'center' },
});
