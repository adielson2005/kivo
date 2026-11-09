import { Check, X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, type TextStyle, View } from 'react-native';

import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, size, space } from '@/theme/tokens';

import { Text } from './Text';

type ChipProps = {
  label: string;
  selected?: boolean;
  onPress: () => void;
  /** checkbox para múltipla escolha; radio para escolha única. */
  role?: 'checkbox' | 'radio' | 'button';
  testID?: string;
};

/** Filtro / seleção compacta. Seleção indicada por cor E por ícone. */
export function Chip({ label, selected = false, onPress, role = 'button', testID }: ChipProps) {
  const { c } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole={role}
      accessibilityState={role === 'button' ? { selected } : { checked: selected }}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={(s) => [
        styles.chip,
        {
          backgroundColor: selected ? c.text : s.pressed || isHovered(s) ? c.surfaceMuted : c.surface,
          borderColor: selected ? c.text : c.border,
        },
      ]}>
      {selected && role === 'checkbox' ? <Check size={16} color={c.bg} strokeWidth={3} /> : null}
      <Text variant="caption" color={selected ? c.bg : c.text}>
        {label}
      </Text>
    </Pressable>
  );
}

type OptionProps = {
  title: string;
  description?: string;
  selected: boolean;
  onPress: () => void;
  leading?: ReactNode;
  role?: 'radio' | 'checkbox';
  disabled?: boolean;
  badge?: string;
  /** Depois de verificar: marca a resposta certa e a escolha errada (ícone + cor). */
  result?: 'correct' | 'wrong';
  /** Ajustes de leitura (texto maior / leitura facilitada) para o título. */
  textStyle?: TextStyle;
  testID?: string;
};

/** Opção grande para perguntas de onboarding e questões de múltipla escolha. */
export function OptionCard({
  title,
  description,
  selected,
  onPress,
  leading,
  role = 'radio',
  disabled = false,
  badge,
  result,
  textStyle,
  testID,
}: OptionProps) {
  const { c } = useTheme();
  const tone = result === 'correct' ? { bg: c.successSoft, line: c.success } : result === 'wrong' ? { bg: c.dangerSoft, line: c.danger } : null;
  const resultLabel = result === 'correct' ? ', resposta correta' : result === 'wrong' ? ', sua resposta, incorreta' : '';
  return (
    <Pressable
      testID={testID}
      accessibilityRole={role}
      accessibilityState={{ checked: selected, disabled }}
      accessibilityLabel={(description ? `${title}. ${description}` : title) + resultLabel}
      disabled={disabled}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={(s) => [
        styles.option,
        {
          backgroundColor: tone ? tone.bg : selected ? c.primarySoft : s.pressed || (isHovered(s) && !disabled) ? c.surfaceMuted : c.surface,
          borderColor: tone ? tone.line : selected ? c.primary : c.border,
          opacity: disabled && !tone && !selected ? 0.5 : 1,
        },
      ]}>
      {leading}
      <View style={styles.optionText}>
        <Text variant="subheading" style={textStyle}>
          {title}
        </Text>
        {description ? (
          <Text variant="callout" color="textMuted">
            {description}
          </Text>
        ) : null}
      </View>
      {tone ? (
        <View style={[styles.radio, { borderColor: tone.line, backgroundColor: tone.line }]}>
          {result === 'correct' ? <Check size={14} color={c.surface} strokeWidth={3.2} /> : <X size={14} color={c.surface} strokeWidth={3.2} />}
        </View>
      ) : badge ? (
        <Text variant="eyebrow" color="textMuted">
          {badge}
        </Text>
      ) : (
        <View
          style={[
            role === 'radio' ? styles.radio : styles.checkbox,
            { borderColor: selected ? c.primary : c.borderStrong, backgroundColor: selected ? c.primary : 'transparent' },
          ]}>
          {selected ? <Check size={14} color={c.onPrimary} strokeWidth={3.2} /> : null}
        </View>
      )}
    </Pressable>
  );
}

type SegmentedProps<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
};

export function Segmented<T extends string>({ options, value, onChange, label }: SegmentedProps<T>) {
  const { c } = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={[styles.segmented, { backgroundColor: c.surfaceMuted }]}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              haptic.tap();
              onChange(o.value);
            }}
            style={(s) => [
              styles.segment,
              active && { backgroundColor: c.surface, borderColor: c.border, borderWidth: 1 },
              !active && isHovered(s) && { backgroundColor: c.bg },
            ]}>
            <Text variant="caption" color={active ? 'text' : 'textMuted'} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    paddingHorizontal: space.md + 2,
    borderRadius: radius.sm,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
  },
  option: {
    minHeight: 64,
    borderWidth: 1.5,
    borderRadius: radius.md,
    padding: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  optionText: { flex: 1, gap: 2 },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: radius.xs,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmented: { flexDirection: 'row', padding: 4, borderRadius: radius.md, gap: 4 },
  segment: {
    flex: 1,
    minHeight: size.touch - 8,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.sm,
  },
});
