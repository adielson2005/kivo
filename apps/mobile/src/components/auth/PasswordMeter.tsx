import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import type { Strength } from '@/domain/auth';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

/** Medidor de força da senha: 4 barras + rótulo + dica do que melhorar. */
export function PasswordMeter({ strength }: { strength: Strength }) {
  const { c } = useTheme();
  const color = [c.borderStrong, c.danger, c.warning, c.primary, c.success][strength.score];
  return (
    <View
      style={styles.root}
      accessible
      accessibilityLabel={`Força da senha: ${strength.label}.${strength.tip ? ` ${strength.tip}` : ''}`}
      testID="password-meter">
      <View style={styles.bars}>
        {[1, 2, 3, 4].map((i) => (
          <View key={i} style={[styles.bar, { backgroundColor: i <= strength.score ? color : c.track }]} />
        ))}
      </View>
      <Text variant="small" color={color}>
        Senha {strength.label.toLowerCase()}
        {strength.tip ? <Text variant="small" color="textMuted">{` · ${strength.tip}`}</Text> : null}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.xs },
  bars: { flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 5, borderRadius: 3 },
});
