import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Texto da caixinha; pode ter links (`InlineLink`). */
  children: ReactNode;
  /** Rótulo para leitores de tela (o texto inteiro, sem os links). */
  accessibilityLabel: string;
  error?: string;
  testID?: string;
};

/** Caixinha de marcar (aceites e autorizações). Tocar no quadrado ou no texto marca. */
export function CheckRow({ checked, onChange, children, accessibilityLabel, error, testID }: Props) {
  const { c } = useTheme();
  const toggle = () => {
    haptic.tap();
    onChange(!checked);
  };
  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={accessibilityLabel}
        onPress={toggle}
        hitSlop={6}
        testID={testID}
        style={(s) => [styles.row, (s.pressed || isHovered(s)) && { opacity: 0.85 }]}>
        <View
          style={[
            styles.box,
            {
              borderColor: error ? c.danger : checked ? c.primary : c.borderStrong,
              backgroundColor: checked ? c.primary : c.surface,
            },
          ]}>
          {checked ? <Check size={16} color={c.onPrimary} strokeWidth={3} /> : null}
        </View>
        <Text variant="small" style={styles.text}>
          {children}
        </Text>
      </Pressable>
      {error ? (
        <Text variant="small" color="danger" accessibilityRole="alert" testID={testID ? `${testID}-error` : undefined}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

/** Link dentro de um texto (ex.: "Termos de Uso" na caixinha do cadastro). */
export function InlineLink({ label, onPress, testID }: { label: string; onPress: () => void; testID?: string }) {
  return (
    <Text variant="small" color="primary" accessibilityRole="link" onPress={onPress} style={styles.link} testID={testID}>
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  box: {
    width: 22,
    height: 22,
    marginTop: 1,
    borderRadius: radius.xs,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1 },
  link: { textDecorationLine: 'underline' },
});
