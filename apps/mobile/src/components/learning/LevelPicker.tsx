import { Check } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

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

/** Seletor de fases: todas abertas (sem bloqueio), concluídas marcadas com ✓. */
export function LevelPicker({ levels, current, completed, onSelect }: Props) {
  const { c } = useTheme();
  return (
    <View style={styles.row} accessibilityRole="tablist" accessibilityLabel="Fases">
      {levels.map((l, i) => {
        const done = !!completed[l.id];
        const active = i === current;
        return (
          <Pressable
            key={l.id}
            testID={`level-${l.id}`}
            accessibilityRole="tab"
            accessibilityLabel={`${l.title}${done ? ', concluída' : ''}`}
            accessibilityState={{ selected: active }}
            onPress={() => {
              haptic.tap();
              onSelect(i);
            }}
            style={[
              styles.pill,
              {
                backgroundColor: active ? c.text : done ? c.successSoft : c.surface,
                borderColor: active ? c.text : done ? c.success : c.border,
              },
            ]}>
            {done && !active ? <Check size={14} color={c.success} strokeWidth={3} /> : null}
            <Text variant="caption" color={active ? c.bg : done ? 'success' : 'text'}>
              {i + 1}
            </Text>
          </Pressable>
        );
      })}
    </View>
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
    flexDirection: 'row',
    gap: 3,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xs,
  },
});
