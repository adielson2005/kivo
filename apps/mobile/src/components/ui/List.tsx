import { ChevronRight } from 'lucide-react-native';
import { Children, Fragment, type ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { isHovered } from '@/lib/interaction';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, size, space } from '@/theme/tokens';

import { Text } from './Text';

/** Grupo de linhas com divisórias finas — alternativa leve a vários cards. */
export function ListGroup({ children, inset = true }: { children: ReactNode; inset?: boolean }) {
  const { c, e } = useTheme();
  const items = Children.toArray(children).filter(Boolean);
  return (
    <View
      style={[
        styles.group,
        inset && { backgroundColor: c.surface, borderColor: c.border, borderWidth: 1, borderRadius: radius.lg, boxShadow: e.card },
      ]}>
      {items.map((child, i) => (
        <Fragment key={i}>
          {i > 0 ? <View style={[styles.divider, { backgroundColor: c.border, marginLeft: inset ? space.lg : 0 }]} /> : null}
          {child}
        </Fragment>
      ))}
    </View>
  );
}

type ListRowProps = {
  title: string;
  subtitle?: string;
  /** Conteúdo extra sob o subtítulo (etiquetas), sem espremer o título. */
  meta?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  accessibilityHint?: string;
  testID?: string;
  dense?: boolean;
  /** Linhas do subtítulo antes de cortar com "…" (0: mostra tudo). */
  subtitleLines?: number;
};

export function ListRow({
  title,
  subtitle,
  meta,
  leading,
  trailing,
  onPress,
  chevron = !!onPress,
  accessibilityHint,
  testID,
  dense = false,
  subtitleLines = 2,
}: ListRowProps) {
  const { c } = useTheme();
  const content = (
    <>
      {leading}
      <View style={styles.rowText}>
        <Text variant="bodyStrong" numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" color="textMuted" numberOfLines={subtitleLines || undefined}>
            {subtitle}
          </Text>
        ) : null}
        {meta}
      </View>
      {trailing}
      {chevron ? <ChevronRight size={20} color={c.textSubtle} strokeWidth={2.2} /> : null}
    </>
  );
  const pad = { paddingVertical: dense ? space.md : space.md + 2, paddingHorizontal: space.lg };
  if (!onPress) {
    return (
      <View testID={testID} style={[styles.row, pad]}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={(s) => [styles.row, pad, (s.pressed || isHovered(s)) && { backgroundColor: c.surfaceMuted }]}>
      {content}
    </Pressable>
  );
}

type SwitchRowProps = {
  title: string;
  subtitle?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  testID?: string;
};

export function SwitchRow({ title, subtitle, value, onChange, testID }: SwitchRowProps) {
  const { c } = useTheme();
  return (
    <View style={[styles.row, { paddingVertical: space.md, paddingHorizontal: space.lg }]}>
      <View style={styles.rowText}>
        <Text variant="bodyStrong">{title}</Text>
        {subtitle ? (
          <Text variant="caption" color="textMuted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Switch
        testID={testID}
        accessibilityLabel={title}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: c.borderStrong, true: c.successFill }}
        thumbColor={c.surface}
        {...({ activeThumbColor: c.surface } as object)}
      />
    </View>
  );
}

/** Quadrado de ícone com tom de categoria. */
export function IconTile({
  children,
  bg,
  sizePx = 40,
}: {
  children: ReactNode;
  bg: string;
  sizePx?: number;
}) {
  return (
    <View style={[styles.tile, { width: sizePx, height: sizePx, backgroundColor: bg }]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  group: { overflow: 'hidden' },
  divider: { height: StyleSheet.hairlineWidth },
  row: { minHeight: size.touch + 8, flexDirection: 'row', alignItems: 'center', gap: space.md },
  rowText: { flex: 1, gap: 2 },
  tile: { borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
});
