import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { SnowLayer } from '@/components/natal/kit';
import { Text } from '@/components/ui/Text';
import { isHolidaySeason } from '@/lib/season';
import { useTheme } from '@/theme/ThemeProvider';
import { palette, space } from '@/theme/tokens';

import { KivoSymbol, KivoWordmark } from './Logo';

// Mesmo tamanho do splash nativo (app.json → imageWidth 80) para a transição ser contínua.
const SYMBOL_W = 80;
const K = SYMBOL_W / 65; // unidades do viewBox → dp
const SYMBOL_H = 82 * K;
const DOT = 18 * K;
// Pontos do caminho em coordenadas do viewBox (origem 17,9).
const END = { x: 48 * K, y: 17 * K };
const LEG = { x: 47 * K - END.x, y: 67 * K - END.y };
const VERTEX = { x: 15 * K - END.x, y: 43 * K - END.y };

const INTRO_MAX_MS = 1800;
const EXIT_MAX_MS = 700;

type Props = { ready: boolean; onDone: () => void };

/**
 * Abertura da marca: o ponto laranja percorre o "K" — da perna (caminho feito),
 * passando pela haste (base), até a ponta (próximo passo). Depois surge o nome.
 */
export function BrandSplash({ ready, onDone }: Props) {
  const { reduceMotion } = useTheme();
  const [introDone, setIntroDone] = useState(false);

  const dotX = useSharedValue(reduceMotion ? 0 : LEG.x);
  const dotY = useSharedValue(reduceMotion ? 0 : LEG.y);
  const dotScale = useSharedValue(reduceMotion ? 1 : 0);
  const lift = useSharedValue(0);
  const word = useSharedValue(reduceMotion ? 1 : 0);
  const fade = useSharedValue(1);

  // Rede de segurança: a abertura nunca prende o app, mesmo se as animações
  // não rodarem (aba em segundo plano, aparelho lento, quadro descartado).
  useEffect(() => {
    const t = setTimeout(() => setIntroDone(true), INTRO_MAX_MS);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!ready || !introDone) return;
    const t = setTimeout(onDone, EXIT_MAX_MS);
    return () => clearTimeout(t);
  }, [ready, introDone, onDone]);

  useEffect(() => {
    void SplashScreen.hideAsync();
    if (reduceMotion) {
      lift.value = -36;
      const t = setTimeout(() => setIntroDone(true), 500);
      return () => clearTimeout(t);
    }
    const ease = Easing.inOut(Easing.cubic);
    dotScale.value = withTiming(1, { duration: 180 });
    dotX.value = withDelay(120, withSequence(withTiming(VERTEX.x, { duration: 300, easing: ease }), withTiming(0, { duration: 340, easing: ease })));
    dotY.value = withDelay(120, withSequence(withTiming(VERTEX.y, { duration: 300, easing: ease }), withTiming(0, { duration: 340, easing: ease })));
    lift.value = withDelay(820, withTiming(-36, { duration: 380, easing: Easing.out(Easing.cubic) }));
    word.value = withDelay(900, withTiming(1, { duration: 380 }, (finished) => {
      if (finished) scheduleOnRN(setIntroDone, true);
    }));
  }, [reduceMotion, dotScale, dotX, dotY, lift, word]);

  useEffect(() => {
    if (!ready || !introDone) return;
    fade.value = withDelay(reduceMotion ? 0 : 250, withTiming(0, { duration: 280 }, (finished) => {
      if (finished) scheduleOnRN(onDone);
    }));
  }, [ready, introDone, fade, onDone, reduceMotion]);

  const root = useAnimatedStyle(() => ({ opacity: fade.value }));
  const symbol = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }] }));
  const dot = useAnimatedStyle(() => ({
    transform: [{ translateX: dotX.value }, { translateY: dotY.value }, { scale: dotScale.value }],
  }));
  const wordStyle = useAnimatedStyle(() => ({
    opacity: word.value,
    transform: [{ translateY: (1 - word.value) * 12 + lift.value }],
  }));

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.root, root]}
      accessibilityLabel="Kivo Lab. Tecnologia se aprende fazendo."
      pointerEvents={introDone && ready ? 'none' : 'auto'}>
      {/* Neve de Natal na abertura (só na temporada): não encosta na animação do ponto. */}
      {isHolidaySeason() ? <SnowLayer color={palette.ivory100} opacity={0.5} /> : null}
      <Animated.View style={[{ width: SYMBOL_W, height: SYMBOL_H }, symbol]}>
        <KivoSymbol size={SYMBOL_H} ink={palette.ivory100} dot="transparent" />
        <Animated.View
          style={[
            styles.dot,
            { width: DOT, height: DOT, borderRadius: DOT / 2, left: END.x - DOT / 2, top: END.y - DOT / 2 },
            dot,
          ]}
        />
      </Animated.View>
      <Animated.View style={[styles.word, wordStyle]}>
        <KivoWordmark height={36} ink={palette.ivory100} />
        <Text variant="callout" color="#C9CEDC" align="center">
          Tecnologia se aprende fazendo.
        </Text>
      </Animated.View>
      <View style={styles.spacer} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: palette.navy900,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  dot: { position: 'absolute', backgroundColor: palette.orange500 },
  word: { position: 'absolute', top: '50%', marginTop: SYMBOL_H / 2 + space.lg, alignItems: 'center', gap: space.md },
  spacer: { height: 0 },
});
