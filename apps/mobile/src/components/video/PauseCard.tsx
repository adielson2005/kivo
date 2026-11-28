import { Brain, Check, Star, Timer, X, Zap, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, FadeInUp, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import type { PauseMode } from '@/domain/episode';
import type { VideoCheck } from '@/content/videoChecks';
import { isHovered } from '@/lib/interaction';
import { fontFamily, radius, space } from '@/theme/tokens';

import { STUDIO, VIVID } from './palette';

const MODE: Record<PauseMode, { label: string; Icon: LucideIcon; color: string }> = {
  mission: { label: 'Missão', Icon: Star, color: STUDIO.yellow },
  quick: { label: 'Pausa rápida', Icon: Zap, color: STUDIO.cyan },
  flash: { label: 'Desafio relâmpago', Icon: Timer, color: STUDIO.pink },
  think: { label: 'Pausa para pensar', Icon: Brain, color: STUDIO.violet },
};

export type PauseState = {
  chosen: string | null;
  /** O tempo acabou antes da resposta (desafio relâmpago). */
  timedOut: boolean;
  /** O relógio do desafio relâmpago: quando acaba (ms), se estiver correndo. */
  endsAt: number | null;
};

type Props = {
  check: VideoCheck;
  mode: PauseMode;
  state: PauseState;
  seconds: number;
  onAnswer: (id: string) => void;
  onContinue: () => void;
};

/**
 * A pausa interativa no meio do vídeo: a pergunta ocupa a tela, as alternativas viram botões
 * grandes e coloridos, e depois da resposta aparece a explicação. No desafio relâmpago, uma
 * barra de tempo encolhe até zero.
 */
export function PauseCard({ check, mode, state, seconds, onAnswer, onContinue }: Props) {
  const { label, Icon, color } = MODE[mode];
  const answered = state.chosen !== null || state.timedOut;
  const right = state.chosen === check.correct;

  return (
    <View style={styles.wrap} testID="video-pause">
      <Animated.View entering={FadeInDown.springify().damping(14)} style={styles.head}>
        <View style={[styles.tag, { backgroundColor: color }]}>
          <Icon size={14} color={STUDIO.bgDeep} strokeWidth={2.6} />
          <Text variant="caption" color={STUDIO.bgDeep}>
            {label}
          </Text>
        </View>
        {mode === 'flash' ? <Countdown endsAt={state.endsAt} seconds={seconds} stopped={answered} /> : null}
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(120)}>
        <Text variant="question" color={STUDIO.ink} accessibilityRole="header" testID="video-pause-question">
          {check.question}
        </Text>
      </Animated.View>

      <View style={styles.options}>
        {check.options.map((o, i) => {
          const isRight = answered && o.id === check.correct;
          const isWrong = answered && o.id === state.chosen && !right;
          const tint = isRight ? STUDIO.green : isWrong ? STUDIO.red : VIVID[i % VIVID.length];
          return (
            <Animated.View key={o.id} entering={FadeInDown.delay(200 + i * 110).springify().damping(15)}>
              <Pressable
                testID={`video-pause-option-${o.id}`}
                accessibilityRole="button"
                accessibilityState={{ disabled: answered, selected: state.chosen === o.id }}
                accessibilityLabel={`Opção ${i + 1}: ${o.text}${isRight ? ', resposta certa' : isWrong ? ', resposta errada' : ''}`}
                disabled={answered}
                onPress={() => onAnswer(o.id)}
                style={(s) => [
                  styles.option,
                  { borderColor: tint, backgroundColor: isRight || isWrong ? `${tint}33` : s.pressed || isHovered(s) ? `${tint}26` : STUDIO.panelSoft },
                  answered && !isRight && !isWrong && styles.faded,
                ]}>
                <View style={[styles.letter, { backgroundColor: tint }]}>
                  {isRight ? <Check size={14} color={STUDIO.bgDeep} strokeWidth={3} /> : isWrong ? <X size={14} color={STUDIO.bgDeep} strokeWidth={3} /> : <Text variant="caption" color={STUDIO.bgDeep}>{i + 1}</Text>}
                </View>
                <Text variant="bodyStrong" color={STUDIO.ink} style={styles.flex}>
                  {o.text}
                </Text>
              </Pressable>
            </Animated.View>
          );
        })}
      </View>

      {answered ? (
        <Animated.View entering={FadeIn.duration(220)} style={[styles.feedback, { borderColor: right ? STUDIO.green : STUDIO.pink }]} testID="video-pause-feedback">
          <Text variant="subheading" color={right ? STUDIO.green : STUDIO.pink}>
            {state.timedOut ? 'Tempo esgotado!' : right ? 'Acertou!' : 'Não foi dessa vez'}
          </Text>
          <Text variant="callout" color={STUDIO.ink}>
            {check.explanation}
          </Text>
          <Button label="Continuar o vídeo" compact onPress={onContinue} testID="video-pause-continue" />
        </Animated.View>
      ) : null}
    </View>
  );
}

/** A barra do desafio relâmpago: encolhe até zero, com os segundos que faltam. */
function Countdown({ endsAt, seconds, stopped }: { endsAt: number | null; seconds: number; stopped: boolean }) {
  const total = seconds * 1000;
  const fill = useSharedValue(1);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!endsAt || stopped) {
      fill.value = endsAt ? Math.max(0, endsAt - Date.now()) / total : 1;
      return;
    }
    const rest = Math.max(0, endsAt - Date.now());
    fill.value = rest / total;
    fill.value = withTiming(0, { duration: rest, easing: Easing.linear });
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [endsAt, stopped, total, fill]);

  const bar = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));
  const secs = endsAt ? Math.ceil(Math.max(0, endsAt - now) / 1000) : seconds;
  return (
    <View style={styles.timer} accessibilityLabel={`${secs} segundos`}>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, { backgroundColor: secs <= 3 ? STUDIO.red : STUDIO.pink }, bar]} />
      </View>
      <Text style={styles.secs} color={secs <= 3 ? STUDIO.red : STUDIO.ink}>
        {secs}s
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { gap: space.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 5, paddingHorizontal: 10, borderRadius: radius.full },
  options: { gap: space.sm },
  option: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderWidth: 2, borderRadius: radius.md, paddingVertical: space.sm + 2, paddingHorizontal: space.md },
  faded: { opacity: 0.45 },
  letter: { width: 26, height: 26, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  feedback: { gap: space.sm, borderWidth: 2, borderRadius: radius.md, padding: space.md, backgroundColor: 'rgba(6,12,34,0.6)' },
  timer: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  track: { flex: 1, height: 8, borderRadius: 4, backgroundColor: STUDIO.line, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  secs: { fontFamily: fontFamily.extrabold, fontSize: 16, minWidth: 34, textAlign: 'right' },
});
