import { Check } from 'lucide-react-native';
import { type LayoutRectangle, Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { GlidePill, useGlideTo, usePressScale } from '@/components/ui/glide';
import { Text } from '@/components/ui/Text';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, size, space } from '@/theme/tokens';

type Props = {
  levels: { id: string; title: string }[];
  current: number;
  completed: Record<string, unknown>;
  onSelect: (index: number) => void;
};

/**
 * Seletor de fases: todas abertas (sem bloqueio), concluídas marcadas com ✓ e verde.
 * A fase atual é uma pílula escura que desliza até a fase escolhida.
 */
export function LevelPicker({ levels, current, completed, onSelect }: Props) {
  const { c } = useTheme();
  const glide = useGlideTo(levels[current]?.id ?? null, { depth: 0.12, stretch: 0.8 });
  return (
    <View style={styles.row} accessibilityRole="tablist" accessibilityLabel="Fases">
      <GlidePill glide={glide} style={[styles.pill, styles.glide, { backgroundColor: c.text }]} />
      {levels.map((l, i) => (
        <Level
          key={l.id}
          id={l.id}
          number={i + 1}
          title={l.title}
          done={!!completed[l.id]}
          active={i === current}
          onLayout={(box) => glide.measure(l.id, box)}
          onPress={() => {
            haptic.tap();
            onSelect(i);
          }}
        />
      ))}
    </View>
  );
}

function Level({
  id,
  number,
  title,
  done,
  active,
  onPress,
  onLayout,
}: {
  id: string;
  number: number;
  title: string;
  done: boolean;
  active: boolean;
  onPress: () => void;
  onLayout: (box: LayoutRectangle) => void;
}) {
  const { c } = useTheme();
  const press = usePressScale(0.9);
  return (
    <Pressable
      testID={`level-${id}`}
      accessibilityRole="tab"
      accessibilityLabel={`${title}${done ? ', concluída' : ''}`}
      accessibilityState={{ selected: active }}
      onLayout={(e) => onLayout(e.nativeEvent.layout)}
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={[
        styles.pill,
        {
          // A ativa fica transparente: a pílula escura que desliza é o fundo dela.
          backgroundColor: active ? 'transparent' : done ? c.successSoft : c.surface,
          borderColor: active ? 'transparent' : done ? c.success : c.border,
        },
      ]}>
      <Animated.View style={[styles.inner, press.style]}>
        {done && !active ? <Check size={14} color={c.success} strokeWidth={3} /> : null}
        <Text variant="caption" color={active ? c.bg : done ? 'success' : 'text'}>
          {number}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.xs + 2 },
  pill: {
    flex: 1,
    maxWidth: 64,
    minWidth: 36,
    height: size.touch - 8,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xs,
  },
  // A pílula que desliza recebe tamanho e posição da animação.
  glide: { flex: 0, maxWidth: undefined, minWidth: undefined, borderWidth: 0 },
  inner: { flexDirection: 'row', gap: 3, alignItems: 'center' },
});
