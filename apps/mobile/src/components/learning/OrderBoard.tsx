import { Check, Plus, X } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import type { SlotState } from '@/domain/games/algorithm';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, size, space, typography } from '@/theme/tokens';

export type OrderItem = { id: string; text: string; indent?: 0 | 1 };

type Props = {
  items: OrderItem[];
  placed: string[];
  slots: number;
  onChange: (placed: string[]) => void;
  /** Depois de verificar: estado de cada posição. */
  states?: SlotState[];
  locked?: boolean;
  mono?: boolean;
};

/**
 * Montagem de sequência por toque (sem arrastar): toque num bloco para colocá-lo
 * na próxima posição; toque numa posição para devolvê-lo. Funciona com uma mão,
 * leitor de tela e em aparelhos modestos.
 */
export function OrderBoard({ items, placed, slots, onChange, states, locked = false, mono = false }: Props) {
  const { c } = useTheme();
  const byId = new Map(items.map((i) => [i.id, i]));
  const pool = items.filter((i) => !placed.includes(i.id));
  const textStyle = mono ? [typography.code, { color: c.text }] : null;

  const place = (id: string) => {
    if (locked || placed.length >= slots) return;
    haptic.tap();
    onChange([...placed, id]);
  };
  const remove = (index: number) => {
    if (locked) return;
    haptic.tap();
    onChange(placed.filter((_, i) => i !== index));
  };

  return (
    <View style={styles.root}>
      <View style={styles.group}>
        <Text variant="eyebrow" color="textMuted">
          Sua sequência · {placed.length}/{slots}
        </Text>
        {Array.from({ length: slots }, (_, i) => {
          const item = placed[i] ? byId.get(placed[i]) : undefined;
          const state = states?.[i];
          if (!item) {
            return (
              <View key={`empty-${i}`} style={[styles.slot, styles.empty, { borderColor: c.borderStrong }]}>
                <Text variant="caption" color="textSubtle">
                  {i + 1}
                </Text>
              </View>
            );
          }
          const tint = state === 'ok' ? c.success : state === 'wrong' ? c.danger : c.text;
          return (
            <Animated.View key={item.id} entering={FadeIn.duration(160)} layout={LinearTransition.duration(180)}>
              <Pressable
                testID={`slot-${i}`}
                accessibilityRole="button"
                accessibilityLabel={`Posição ${i + 1}: ${item.text}${state === 'ok' ? ', correto' : state === 'wrong' ? ', revise' : ''}. Toque para remover.`}
                disabled={locked}
                onPress={() => remove(i)}
                style={({ pressed }) => [
                  styles.slot,
                  {
                    marginLeft: item.indent ? space['2xl'] : 0,
                    backgroundColor: state === 'ok' ? c.successSoft : state === 'wrong' ? c.dangerSoft : pressed ? c.surfaceMuted : c.surface,
                    borderColor: state === 'ok' ? c.success : state === 'wrong' ? c.danger : c.border,
                  },
                ]}>
                <View style={[styles.num, { backgroundColor: state ? tint : c.text }]}>
                  {state === 'ok' ? (
                    <Check size={13} color={c.surface} strokeWidth={3.5} />
                  ) : state === 'wrong' ? (
                    <X size={13} color={c.surface} strokeWidth={3.5} />
                  ) : (
                    <Text variant="small" color={c.surface}>
                      {i + 1}
                    </Text>
                  )}
                </View>
                <Text variant="callout" style={[styles.flex, textStyle]}>
                  {item.text}
                </Text>
              </Pressable>
            </Animated.View>
          );
        })}
      </View>

      {!locked ? (
        <View style={styles.group}>
          <Text variant="eyebrow" color="textMuted">
            {pool.length > 0 ? 'Toque para adicionar' : 'Todos os blocos foram usados'}
          </Text>
          <View style={styles.pool}>
            {pool.map((item) => (
              <Animated.View key={item.id} layout={LinearTransition.duration(180)} entering={FadeIn.duration(160)}>
                <Pressable
                  testID={`block-${item.id}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Adicionar: ${item.text}`}
                  accessibilityState={{ disabled: placed.length >= slots }}
                  onPress={() => place(item.id)}
                  style={({ pressed }) => [
                    styles.block,
                    {
                      backgroundColor: pressed ? c.surfacePressed : c.surfaceMuted,
                      borderColor: c.border,
                      opacity: placed.length >= slots ? 0.5 : 1,
                    },
                  ]}>
                  <Plus size={16} color={c.textMuted} strokeWidth={2.6} />
                  <Text variant="callout" style={[styles.flex, textStyle]}>
                    {item.text}
                  </Text>
                </Pressable>
              </Animated.View>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.xl },
  group: { gap: space.sm },
  flex: { flex: 1 },
  slot: {
    minHeight: size.touch + 4,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  empty: { borderStyle: 'dashed', justifyContent: 'center' },
  num: { width: 24, height: 24, borderRadius: radius.xs, alignItems: 'center', justifyContent: 'center' },
  pool: { gap: space.sm },
  block: {
    minHeight: size.touch,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
});
