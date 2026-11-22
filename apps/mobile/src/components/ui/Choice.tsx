import { Check, X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import {
  type LayoutRectangle,
  Pressable,
  ScrollView,
  type StyleProp,
  StyleSheet,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';
import Animated from 'react-native-reanimated';

import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { type Glass, useGlass } from '@/theme/glass';
import { useTheme } from '@/theme/ThemeProvider';
import { fontFamily, radius, size, space } from '@/theme/tokens';

import { GlidePill, useGlideTo, usePressScale } from './glide';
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
  /** md: ajustes e filtros. lg: escolha principal da tela (ex.: Entrar | Criar conta). */
  size?: 'md' | 'lg';
  /** Vidro no claro, como no iPhone: trilho transparente, lente branca, e a opção vira branca sob o dedo. */
  glass?: boolean;
};

/**
 * Controle segmentado no estilo do iOS: a opção escolhida é uma pílula clara que desliza com
 * mola (a mesma animação da barra inferior) e o texto encolhe de leve ao tocar.
 */
export function Segmented<T extends string>({ options, value, onChange, label, size: sz = 'md', glass: useGlassLook = false }: SegmentedProps<T>) {
  const { c, e, scheme } = useTheme();
  const glassy = useGlass();
  const g = useGlassLook ? glassy : null;
  // Opções largas: achata pouco e quase não estica, para a pílula não passar da borda.
  const glide = useGlideTo(value, { depth: 0.08, stretch: 0.15 });
  const lg = sz === 'lg';
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={[styles.segmented, lg && styles.segmentedLg, g ? [g.whiteTrack, lg && styles.trackGlassLg] : { backgroundColor: c.surfaceMuted }]}>
      <GlidePill
        glide={glide}
        style={[
          styles.segmentPill,
          lg && styles.segmentPillLg,
          g ? [g.whiteThumb, lg && styles.thumbGlassLg] : { backgroundColor: scheme === 'dark' ? c.surfacePressed : c.surface, borderColor: c.border, boxShadow: e.card },
        ]}
      />
      {options.map((o) => (
        <Segment
          key={o.value}
          label={o.label}
          active={o.value === value}
          large={lg}
          glass={g}
          onLayout={(box) => glide.measure(o.value, box)}
          onPress={() => {
            if (o.value === value) return;
            haptic.tap();
            onChange(o.value);
          }}
        />
      ))}
    </View>
  );
}

function Segment({
  label,
  active,
  large,
  glass: gl,
  onPress,
  onLayout,
}: {
  label: string;
  active: boolean;
  large: boolean;
  glass?: Glass | null;
  onPress: () => void;
  onLayout: (box: LayoutRectangle) => void;
}) {
  const { c } = useTheme();
  const press = usePressScale(0.94);
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      onLayout={(ev) => onLayout(ev.nativeEvent.layout)}
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={(s) => [
        styles.segment,
        large && styles.segmentLg,
        !active && gl && (isHovered(s) || s.pressed) && [styles.segmentHover, large && styles.thumbGlassLg],
        !active && !gl && isHovered(s) && { backgroundColor: c.surfacePressed },
      ]}>
      <Animated.View style={press.style}>
        <Text
          variant={large ? 'callout' : 'caption'}
          color={active ? 'text' : 'textMuted'}
          style={active ? styles.segmentActive : null}
          numberOfLines={1}>
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

type FilterBarProps = {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  label: string;
  /** Quebra em linhas (desktop) em vez de rolar para o lado. */
  wrap?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
};

/**
 * Filtros de uma lista (ex.: áreas no Explorar): a escolha é uma pílula escura que desliza
 * entre os filtros, inclusive de uma linha para outra.
 */
export function FilterBar({ options, value, onChange, label, wrap = false, contentStyle, style }: FilterBarProps) {
  const { c } = useTheme();
  const glide = useGlideTo(value, { depth: 0.08, stretch: 0.4 });
  const items = (
    <>
      <GlidePill glide={glide} style={[styles.filterPill, { backgroundColor: c.text }]} />
      {options.map((o) => (
        <Filter
          key={o.value}
          label={o.label}
          active={o.value === value}
          onLayout={(box) => glide.measure(o.value, box)}
          onPress={() => {
            haptic.tap();
            onChange(o.value);
          }}
        />
      ))}
    </>
  );
  return wrap ? (
    <View accessibilityLabel={label} style={[styles.filters, styles.filtersWrap, style, contentStyle]}>
      {items}
    </View>
  ) : (
    <ScrollView
      horizontal
      accessibilityLabel={label}
      style={style}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.filters, contentStyle]}>
      {items}
    </ScrollView>
  );
}

function Filter({
  label,
  active,
  onPress,
  onLayout,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  onLayout: (box: LayoutRectangle) => void;
}) {
  const { c } = useTheme();
  const press = usePressScale(0.93);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onLayout={(ev) => onLayout(ev.nativeEvent.layout)}
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={(s) => [
        styles.chip,
        {
          borderColor: active ? 'transparent' : c.border,
          backgroundColor: active ? 'transparent' : s.pressed || isHovered(s) ? c.surfaceMuted : c.surface,
        },
      ]}>
      <Animated.View style={press.style}>
        <Text variant="caption" color={active ? c.bg : c.text}>
          {label}
        </Text>
      </Animated.View>
    </Pressable>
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
  segmentedLg: { padding: 3, gap: 0 },
  segment: {
    flex: 1,
    minHeight: size.touch - 8,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.sm,
  },
  segmentLg: { minHeight: 40, borderRadius: radius.md - 3 },
  segmentPill: { borderRadius: radius.sm, borderWidth: 1 },
  segmentPillLg: { borderRadius: radius.md - 3, borderWidth: 0 },
  // Vidro: recuo de 4 em volta e cantos concêntricos (trilho 14 = pílula 10 + 4).
  trackGlassLg: { padding: 4, borderRadius: 14 },
  thumbGlassLg: { borderRadius: 10 },
  segmentHover: { backgroundColor: 'rgba(255, 255, 255, 0.85)' },
  lensEdge: { borderWidth: StyleSheet.hairlineWidth },
  segmentActive: { fontFamily: fontFamily.bold },
  filters: { flexDirection: 'row', gap: space.sm },
  filtersWrap: { flexWrap: 'wrap' },
  filterPill: { borderRadius: radius.sm },
});
