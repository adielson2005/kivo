/**
 * Peças das aventuras de Natal (batalha e defesa): cenas com diálogo, neve caindo de verdade,
 * números que sobem e a fila de animações que mostra a luta passo a passo.
 */
import { ChevronRight, FastForward } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';

import { useNatal } from '@/components/natal/kit';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import type { Line } from '@/domain/games/natal/batalha';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { Portrait, SleighTeam, SPEAKER_COLORS, SPEAKER_NAMES } from './Characters';

/** Testes desligam as animações em laço (ver jest.setup.js). */
const STATIC = (globalThis as { __KIVO_STATIC_MASCOT__?: boolean }).__KIVO_STATIC_MASCOT__ === true;

/** Sem animação (reduzir movimento, ou nos testes): tudo acontece na hora. */
export function useInstant(): boolean {
  const { reduceMotion } = useTheme();
  return reduceMotion || STATIC;
}

/**
 * Toca uma lista de passos com intervalo entre eles (a luta "em câmera lenta"). Enquanto toca,
 * `busy` fica ligado para bloquear os botões. Sem animação, tudo acontece de uma vez.
 */
export function usePlayback() {
  const instant = useInstant();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const play = <T,>(items: readonly T[], each: (item: T, i: number) => void, gap: (item: T) => number, done?: () => void) => {
    if (instant || items.length === 0) {
      items.forEach(each);
      done?.();
      return;
    }
    setBusy(true);
    let at = 0;
    items.forEach((item, i) => {
      timers.current.push(setTimeout(() => each(item, i), at));
      at += gap(item);
    });
    timers.current.push(
      setTimeout(() => {
        setBusy(false);
        done?.();
      }, at),
    );
  };
  const cancel = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setBusy(false);
  };
  return { play, cancel, busy, instant };
}

const FLAKES = [
  [6, 0, 2.2, 5200],
  [18, 30, 1.6, 6400],
  [30, 10, 2.6, 4800],
  [44, 55, 1.8, 7000],
  [56, 20, 2.2, 5600],
  [68, 70, 1.5, 6800],
  [80, 5, 2.4, 5000],
  [92, 40, 1.7, 6200],
  [12, 75, 2, 5800],
  [62, 88, 1.6, 6600],
] as const;

function Flake({ x, start, r, ms, height, color }: { x: number; start: number; r: number; ms: number; height: number; color: string }) {
  const y = useSharedValue((start / 100) * height);
  useEffect(() => {
    // Cai do ponto inicial até embaixo, e depois em laço do topo.
    const first = ms * (1 - start / 100);
    y.value = withTiming(height + 8, { duration: first, easing: Easing.linear }, () => {
      y.value = -8;
      y.value = withRepeat(withTiming(height + 8, { duration: ms, easing: Easing.linear }), -1, false);
    });
  }, [height, ms, start, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', left: `${x}%`, top: 0, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: color, opacity: 0.8 },
        style,
      ]}
    />
  );
}

/** Neve caindo sobre a cena (parada se o movimento estiver reduzido). */
export function FallingSnow({ height }: { height: number }) {
  const n = useNatal();
  const instant = useInstant();
  if (instant || height <= 0) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {FLAKES.map(([x, start, r, ms], i) => (
        <Flake key={i} x={x} start={start} r={r} ms={ms} height={height} color={n.snow} />
      ))}
    </View>
  );
}

export type Float = { id: number; text: string; color: string };

/** Número (ou aviso curto) que sobe e some: dano, cura, "Bloqueado!". */
export function FloatText({ text, color }: { text: string; color: string }) {
  const instant = useInstant();
  const y = useSharedValue(0);
  const o = useSharedValue(1);
  useEffect(() => {
    if (instant) return;
    y.value = withTiming(-34, { duration: 900, easing: Easing.out(Easing.quad) });
    o.value = withDelay(450, withTiming(0, { duration: 450 }));
  }, [instant, o, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }], opacity: o.value }));
  return (
    <Animated.View pointerEvents="none" style={[styles.float, style]}>
      <Text variant="bodyStrong" style={[styles.floatText, { color }]}>
        {text}
      </Text>
    </Animated.View>
  );
}

/** Lista de textos flutuantes com prazo de validade. */
export function useFloats() {
  const [floats, setFloats] = useState<(Float & { at: string })[]>([]);
  const seq = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const add = (at: string, text: string, color: string) => {
    const id = ++seq.current;
    setFloats((f) => [...f.slice(-8), { id, at, text, color }]);
    timers.current.push(setTimeout(() => setFloats((f) => f.filter((x) => x.id !== id)), 1000));
  };
  const at = (who: string) => floats.filter((f) => f.at === who);
  return { add, at };
}

/** Pulso (para disparar animações a partir de eventos): muda o `n` a cada vez. */
export type Pulse = { kind: string; n: number };

/**
 * Cena com diálogo: quem fala, o retrato e a fala. "Continuar" passa a fala; "Pular" vai direto
 * para o fim. `ending`: o trenó atravessa o céu (a cena final da história).
 */
export function Cutscene({
  lines,
  onDone,
  ending = false,
  doneLabel = 'Continuar',
  testID = 'cutscene',
}: {
  lines: readonly Line[];
  onDone: () => void;
  ending?: boolean;
  doneLabel?: string;
  testID?: string;
}) {
  const { c } = useTheme();
  const n = useNatal();
  const instant = useInstant();
  const [i, setI] = useState(0);
  const line = lines[i];
  const last = i >= lines.length - 1;
  const fly = useSharedValue(0);
  useEffect(() => {
    if (!ending || instant) return;
    fly.value = withRepeat(withTiming(1, { duration: 4200, easing: Easing.inOut(Easing.quad) }), -1, false);
  }, [ending, fly, instant]);
  const flyStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -170 + fly.value * 520 }, { translateY: 26 - fly.value * 40 }, { rotate: `${-6 * fly.value}deg` }],
  }));

  if (!line) return null;
  const next = () => {
    haptic.tap();
    if (last) onDone();
    else setI(i + 1);
  };

  return (
    <View style={styles.cutscene} testID={testID}>
      {ending ? (
        <View style={[styles.sky, { backgroundColor: n.night }]} testID="cutscene-ending">
          <Animated.View style={[styles.sleigh, flyStyle]}>
            <SleighTeam width={170} />
          </Animated.View>
          <View style={[styles.moon, { backgroundColor: n.gold }]} />
        </View>
      ) : null}
      <Animated.View
        key={i}
        entering={instant ? undefined : FadeInDown.duration(220)}
        style={[styles.bubble, { backgroundColor: c.surface, borderColor: SPEAKER_COLORS[line.who] }]}>
        <Portrait who={line.who} size={60} />
        <View style={styles.bubbleText}>
          <Text variant="small" style={{ color: SPEAKER_COLORS[line.who], fontWeight: '700' }}>
            {SPEAKER_NAMES[line.who]}
          </Text>
          <Text variant="body" testID={`${testID}-line`}>
            {line.text}
          </Text>
        </View>
      </Animated.View>
      <View style={styles.dots}>
        {lines.map((_, k) => (
          <View key={k} style={[styles.dot, { backgroundColor: k <= i ? SPEAKER_COLORS[line.who] : c.border }]} />
        ))}
      </View>
      <View style={styles.buttons}>
        <Button label={last ? doneLabel : 'Continuar'} icon={ChevronRight} onPress={next} testID={`${testID}-next`} />
        {!last ? (
          <Button
            label="Pular cena"
            variant="quiet"
            leadingIcon={FastForward}
            onPress={() => {
              haptic.tap();
              onDone();
            }}
            testID={`${testID}-skip`}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  float: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center', zIndex: 10 },
  floatText: {
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 3,
    textShadowOffset: { width: 0, height: 1 },
  },
  cutscene: { gap: space.md },
  sky: { height: 120, borderRadius: radius.lg, overflow: 'hidden' },
  sleigh: { position: 'absolute', top: 24, left: 0 },
  moon: { position: 'absolute', top: 14, right: 22, width: 34, height: 34, borderRadius: 17, opacity: 0.9 },
  bubble: { flexDirection: 'row', gap: space.md, padding: space.md, borderRadius: radius.lg, borderWidth: 2, alignItems: 'flex-start' },
  bubbleText: { flex: 1, gap: space.xxs },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: space.xs },
  dot: { width: 8, height: 8, borderRadius: 4 },
  buttons: { gap: space.sm },
});
