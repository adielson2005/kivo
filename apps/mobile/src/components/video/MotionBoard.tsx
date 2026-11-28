import { ArrowDown, Check, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInRight,
  SlideInLeft,
  SlideInRight,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';

import { CodeBlock } from '@/components/learning/CodeBlock';
import { Text } from '@/components/ui/Text';
import type { Board } from '@/content/videoLessons';
import { useLayout } from '@/hooks/useLayout';
import { useTheme } from '@/theme/ThemeProvider';
import { fontFamily, radius, space, typography } from '@/theme/tokens';

import { STATIC_MOTION, STUDIO, VIVID } from './palette';

/** Lados de uma comparação que mostram o jeito errado (o outro lado é o certo). */
const WRONG_SIDE = /erro|errad|esconde|susto|engasga|vaza|apaga tudo|^sem |só (mostra|confia|placeholder)|difícil|desliga|aceita tudo|faz demais|roda na hora|tudo opcional|pódio aleatório|sem await|sem viewport|sem significado|sem fechar|a cor some|guarda, não/i;

/**
 * O quadro animado da videoaula, no estilo de vídeo editado: títulos que entram palavra por
 * palavra com um traço sublinhando, números que contam até o valor, listas que entram uma a
 * uma, código digitado linha a linha, etapas ligadas por setas e comparações que chegam dos
 * dois lados com um "VS" no meio. Com "menos movimento", tudo aparece pronto.
 */
export function MotionBoard({ board, accent }: { board: Board; accent: string }) {
  switch (board.kind) {
    case 'title':
      return <TitleBoard title={board.title} subtitle={board.subtitle} accent={accent} />;
    case 'fact':
      return <FactBoard value={board.value} label={board.label} accent={accent} />;
    case 'points':
      return <PointsBoard title={board.title} items={board.items} />;
    case 'code':
      return <CodeBoard board={board} />;
    case 'flow':
      return <FlowBoard title={board.title} steps={board.steps} />;
    case 'compare':
      return <CompareBoard left={board.left} right={board.right} />;
  }
}

function TitleBoard({ title, subtitle, accent }: { title: string; subtitle?: string; accent: string }) {
  const { compact } = useLayout();
  const words = title.split(' ');
  const line = useSharedValue(STATIC_MOTION ? 1 : 0);
  useEffect(() => {
    line.value = 0;
    line.value = withDelay(words.length * 90 + 120, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }));
  }, [title, words.length, line]);
  const underline = useAnimatedStyle(() => ({ width: `${line.value * 46}%` }));
  return (
    <View style={styles.center}>
      <View style={styles.titleRow}>
        {words.map((w, i) => (
          <Animated.Text
            key={`${i}-${w}`}
            entering={FadeInDown.delay(i * 90).springify().damping(13)}
            style={[styles.titleWord, compact && styles.titleWordCompact]}>
            {w}
          </Animated.Text>
        ))}
      </View>
      <Animated.View style={[styles.underline, { backgroundColor: accent }, underline]} />
      {subtitle ? (
        <Animated.View entering={FadeIn.delay(words.length * 90 + 300)}>
          <Text variant="callout" color={STUDIO.muted} align="center">
            {subtitle}
          </Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

/** "1991", "244px", "-70%", "50+": números inteiros contam até o valor. */
const COUNTABLE = /^(-?)(\d{1,5})(\D{0,3})$/;

function FactBoard({ value, label, accent }: { value: string; label: string; accent: string }) {
  const { reduceMotion } = useTheme();
  const { compact } = useLayout();
  const match = COUNTABLE.exec(value);
  const target = match ? Number(match[2]) : 0;
  const [shown, setShown] = useState(match && !reduceMotion && !STATIC_MOTION ? 0 : target);

  useEffect(() => {
    if (!match || reduceMotion || STATIC_MOTION) return;
    const start = Date.now();
    const id = setInterval(() => {
      const t = Math.min(1, (Date.now() - start) / 900);
      setShown(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t >= 1) clearInterval(id);
    }, 30);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const text = match ? `${match[1]}${reduceMotion ? target : shown}${match[3]}` : value;
  return (
    <View style={styles.center}>
      <Animated.View entering={ZoomIn.springify().damping(11)} style={[styles.factRing, { borderColor: accent }]}>
        <RNTextFit text={text} color={accent} size={compact ? 40 : 54} />
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(350)}>
        <Text variant="subheading" color={STUDIO.ink} align="center">
          {label}
        </Text>
      </Animated.View>
    </View>
  );
}

function RNTextFit({ text, color, size }: { text: string; color: string; size: number }) {
  const fitted = text.length > 8 ? size * 0.62 : text.length > 5 ? size * 0.8 : size;
  return (
    <Text variant="display" color={color} align="center" style={{ fontSize: fitted, lineHeight: fitted * 1.15 }} accessibilityRole="text">
      {text}
    </Text>
  );
}

function PointsBoard({ title, items }: { title?: string; items: string[] }) {
  return (
    <View style={styles.points}>
      {title ? (
        <Animated.View entering={FadeInDown.duration(260)}>
          <Text variant="heading" color={STUDIO.ink}>
            {title}
          </Text>
        </Animated.View>
      ) : null}
      {items.map((item, i) => {
        const color = VIVID[i % VIVID.length];
        return (
          <Animated.View key={item} entering={FadeInRight.delay(200 + i * 260).springify().damping(15)} style={styles.point}>
            <View style={[styles.badge, { backgroundColor: color }]}>
              <Text variant="caption" color={STUDIO.bgDeep}>
                {i + 1}
              </Text>
            </View>
            <Text variant="bodyStrong" color={STUDIO.ink} style={styles.flex}>
              {item}
            </Text>
          </Animated.View>
        );
      })}
    </View>
  );
}

/** O código aparece linha a linha, como alguém digitando ao vivo. */
function CodeBoard({ board }: { board: Extract<Board, { kind: 'code' }> }) {
  const { reduceMotion } = useTheme();
  const instant = reduceMotion || STATIC_MOTION;
  const [shown, setShown] = useState(instant ? board.lines.length : 1);
  // A cena troca o quadro montando outro componente (key no player): começa do zero sozinho.
  useEffect(() => {
    if (instant) return;
    const id = setInterval(() => setShown((n) => (n >= board.lines.length ? n : n + 1)), 320);
    return () => clearInterval(id);
  }, [board, instant]);
  const lines = board.lines.slice(0, instant ? board.lines.length : shown);
  const typing = lines.length < board.lines.length;
  return (
    <View style={styles.codeWrap} accessibilityLabel={board.lines.join('\n')}>
      <CodeBlock
        lines={typing ? [...lines.slice(0, -1), `${lines[lines.length - 1]}▍`] : lines}
        lang={board.lang}
        caption={typing ? undefined : board.caption}
        lineStates={Object.fromEntries((board.focus ?? []).filter((i) => i < lines.length).map((i) => [i, 'selected' as const]))}
      />
    </View>
  );
}

function FlowBoard({ title, steps }: { title?: string; steps: string[] }) {
  const { compact } = useLayout();
  const row = !compact && steps.length <= 4 && steps.every((s) => s.length <= 24);
  return (
    <View style={styles.points} testID="video-flow">
      {title ? (
        <Text variant="heading" color={STUDIO.ink}>
          {title}
        </Text>
      ) : null}
      <View style={row ? styles.flowRow : styles.flowCol}>
        {steps.map((step, i) => {
          const color = VIVID[i % VIVID.length];
          return (
            <Animated.View key={step} entering={(row ? FadeInRight : FadeInDown).delay(i * 420).springify().damping(14)} style={row ? styles.flowStepRow : styles.flowStep}>
              {i > 0 ? (
                <View style={row ? styles.arrowRow : null}>
                  <ArrowDown size={18} color={color} style={row ? styles.arrowTurn : undefined} />
                </View>
              ) : null}
              <View style={[styles.flowBox, row && styles.flex, { borderColor: color, backgroundColor: `${color}22` }]}>
                <Text variant="caption" color={color}>
                  {i + 1}
                </Text>
                <Text variant="bodyStrong" color={STUDIO.ink} align="center">
                  {step}
                </Text>
              </View>
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}

function CompareBoard({ left, right }: Omit<Extract<Board, { kind: 'compare' }>, 'kind'>) {
  const { width } = useLayout();
  // Tela estreita: um lado embaixo do outro, para o código não quebrar no meio.
  const stacked = width < 520;
  const judged = WRONG_SIDE.test(left.title);
  const sides = [
    { side: left, color: judged ? STUDIO.red : STUDIO.cyan, Icon: judged ? X : null, entering: SlideInLeft.springify().damping(16) },
    { side: right, color: judged ? STUDIO.green : STUDIO.orange, Icon: judged ? Check : null, entering: SlideInRight.delay(250).springify().damping(16) },
  ];
  return (
    <View style={[styles.compare, stacked && styles.compareStacked]} testID="video-compare">
      {sides.map(({ side, color, Icon, entering }) => (
        <Animated.View key={side.title} entering={entering} style={[styles.side, { borderColor: color, backgroundColor: `${color}1A` }]}>
          <View style={styles.sideHead}>
            {Icon ? <Icon size={18} color={color} strokeWidth={3} /> : null}
            <Text variant="subheading" color={color} style={styles.flex}>
              {side.title}
            </Text>
          </View>
          {side.items.map((item) => (
            <Text key={item} style={styles.sideItem} color={STUDIO.ink}>
              {item}
            </Text>
          ))}
        </Animated.View>
      ))}
      <Animated.View entering={ZoomIn.delay(500).springify()} style={styles.vs} pointerEvents="none">
        <Text variant="caption" color={STUDIO.bgDeep}>
          VS
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', gap: space.md, paddingVertical: space.md },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 10 },
  titleWord: { fontFamily: fontFamily.extrabold, fontSize: 38, lineHeight: 44, letterSpacing: -1, color: STUDIO.ink },
  titleWordCompact: { fontSize: 28, lineHeight: 34 },
  underline: { height: 6, borderRadius: 3 },
  factRing: { borderWidth: 3, borderRadius: radius.full, minWidth: 150, minHeight: 150, paddingHorizontal: space.lg, alignItems: 'center', justifyContent: 'center' },
  points: { gap: space.md, paddingVertical: space.xs },
  point: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  badge: { width: 26, height: 26, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  codeWrap: { gap: space.sm },
  flowCol: { gap: 2 },
  flowRow: { flexDirection: 'row', alignItems: 'stretch', gap: 2 },
  flowStep: { alignItems: 'center', gap: 2 },
  flowStepRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 2 },
  arrowRow: { paddingHorizontal: 2 },
  arrowTurn: { transform: [{ rotate: '-90deg' }] },
  flowBox: { borderWidth: 2, borderRadius: radius.md, paddingVertical: space.sm, paddingHorizontal: space.md, alignSelf: 'stretch', alignItems: 'center', gap: 2 },
  compare: { flexDirection: 'row', gap: space.lg },
  compareStacked: { flexDirection: 'column' },
  side: { flex: 1, borderWidth: 2, borderRadius: radius.md, padding: space.md, gap: space.xs },
  sideHead: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  sideItem: { ...typography.code, fontSize: 13, lineHeight: 20 },
  vs: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 34,
    height: 34,
    marginLeft: -17,
    marginTop: -17,
    borderRadius: 17,
    backgroundColor: STUDIO.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
