import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { palette, typography } from '@/theme/tokens';

/** Testes: sem laços (ver jest.setup.js). */
const STATIC = (globalThis as { __KIVO_STATIC_MASCOT__?: boolean }).__KIVO_STATIC_MASCOT__ === true;

const WORDS = ['fazendo', 'jogando', 'praticando', 'errando e tentando'];
const EVERY_MS = 2600;

/**
 * "Tecnologia se aprende fazendo." — o lema da marca, com a última palavra trocando
 * (jogando, praticando…). Leitores de tela ouvem sempre a frase original.
 */
export function RotatingTagline({ size = 26 }: { size?: number }) {
  const { reduceMotion } = useTheme();
  const [i, setI] = useState(0);
  const live = !reduceMotion && !STATIC;

  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => setI((n) => (n + 1) % WORDS.length), EVERY_MS);
    return () => clearInterval(id);
  }, [live]);

  const font = { ...typography.display, fontSize: size, lineHeight: Math.round(size * 1.18), letterSpacing: -size * 0.025 };
  return (
    <View style={styles.row} accessible accessibilityRole="header" accessibilityLabel="Tecnologia se aprende fazendo.">
      <Text style={font} color={palette.ivory100}>
        Tecnologia se aprende{' '}
      </Text>
      <Animated.View key={WORDS[i]} entering={live ? FadeInDown.duration(380) : undefined}>
        <Text style={font} color={palette.orange400}>
          {WORDS[i]}
          <Text style={font} color={palette.ivory100}>
            .
          </Text>
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'baseline' },
});
