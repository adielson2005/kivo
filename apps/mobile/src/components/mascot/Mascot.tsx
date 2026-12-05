import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, type TextStyle, View, type ViewStyle } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';

import { RichText } from '@/components/learning/RichText';
import { haptic } from '@/lib/haptics';
import { isHolidaySeason } from '@/lib/season';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import {
  defaultFace,
  MASCOT_RATIO,
  type MascotFace,
  type MascotPose,
  mascotLayers,
  mascotSvg,
  MOUTH_SHAPES,
  type MouthShape,
  mouthSvg,
  santaHatSvg,
} from './mascotSvg';
import { ORIGIN, useMascotMotion } from './useMascotMotion';

export type { MascotFace, MascotPose, MouthShape };

/** As bocas já prontas (trocam até 25 vezes por segundo enquanto o mascote fala). */
/** O gorro de Natal: corpo inteiro e versão para o avatar (só a cabeça). */
const SANTA_HAT = santaHatSvg();
const SANTA_HAT_HEAD = santaHatSvg(true);

const MOUTHS = Object.fromEntries(MOUTH_SHAPES.map((m) => [m, mouthSvg(m)])) as Record<MouthShape, string>;

/** Quanto cada boca abre (0 fechada, 1 "A" bem aberto): a cabeça acompanha, como a de quem fala. */
const OPENNESS: Record<MouthShape, number> = { X: 0, C: 0.3, I: 0.35, U: 0.5, E: 0.6, O: 0.8, A: 1 };

const poseLabel: Record<MascotPose, string> = {
  thumbsUp: 'fazendo sinal de positivo',
  celebrate: 'comemorando',
  think: 'pensando',
  point: 'apontando uma dica',
  laptop: 'estudando no notebook',
  wave: 'acenando',
  cover: 'tampando os olhos',
};

/** Testes desligam os laços infinitos de animação (ver jest.setup.js). */
const STATIC = (globalThis as { __KIVO_STATIC_MASCOT__?: boolean }).__KIVO_STATIC_MASCOT__ === true;

type MascotProps = {
  pose?: MascotPose;
  face?: MascotFace;
  /** Altura em pt. */
  size?: number;
  label?: string;
  /** Animação de entrada (aparecer subindo). */
  animate?: boolean;
  /** Movimento contínuo: respirar, piscar e o gesto da pose. */
  motion?: boolean;
  /** Toque faz o mascote pular e sorrir. */
  interactive?: boolean;
  /** Pose "cover": afasta as mãos para espiar (ex.: senha visível). */
  peek?: boolean;
  /** Boca de quem fala (videoaulas), acompanhando a voz. Sem ela, o rosto de sempre. */
  mouth?: MouthShape | null;
  /** Gorro de Natal na cabeça (acompanha os movimentos da cabeça). Por padrão, só na temporada. */
  hat?: boolean;
  style?: ViewStyle;
};

/**
 * Mascote oficial da Kivo Lab, corpo inteiro e animado.
 * O desenho é montado em camadas (sombra, braços, corpo, cabeça, olhos e efeitos)
 * para que cada parte se mova: respira, pisca, balança a cabeça e faz o gesto da pose.
 * Respeita "reduzir movimento" (do sistema e do app): aí fica parado.
 */
export function Mascot({
  pose = 'thumbsUp',
  face,
  size = 140,
  label,
  animate = true,
  motion = true,
  interactive = true,
  peek = false,
  mouth = null,
  hat = isHolidaySeason(),
  style,
}: MascotProps) {
  const { reduceMotion } = useTheme();
  const [reacting, setReacting] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentFace: MascotFace = reacting ? 'joy' : (face ?? defaultFace[pose]);
  const layers = useMemo(() => mascotLayers({ pose, face: currentFace }), [pose, currentFace]);
  const live = motion && !reduceMotion && !STATIC;
  const m = useMascotMotion(pose, size, live, peek);
  const w = size * MASCOT_RATIO.full;

  // Falando: a cabeça sobe um tiquinho e inclina nas vogais abertas, e volta nas pausas. A
  // troca é suave (não pula de uma boca para outra), e some com "reduzir movimento".
  const open = useSharedValue(0);
  useEffect(() => {
    const target = mouth ? OPENNESS[mouth] : 0;
    open.value = live ? withTiming(target, { duration: 110, easing: Easing.out(Easing.quad) }) : 0;
  }, [mouth, live, open]);
  const talk = useAnimatedStyle(() => ({
    transform: [
      { translateY: -open.value * size * 0.014 },
      { rotate: `${open.value * 1.8}deg` },
      { scale: 1 + open.value * 0.015 },
    ],
  }));

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const layer = (xml: string, key: string, anim?: object, origin?: string) =>
    xml ? (
      <Animated.View key={key} pointerEvents="none" style={[StyleSheet.absoluteFill, origin ? { transformOrigin: origin } : null, anim]}>
        <SvgXml xml={xml} width={w} height={size} />
      </Animated.View>
    ) : null;

  // Braço da frente principal: o direito acena e aponta; nas outras poses é o esquerdo ("cover": esquerdo e direito).
  const originA = pose === 'wave' || pose === 'point' ? ORIGIN.right : ORIGIN.left;

  const figure = (
    <View style={{ width: w, height: size }}>
      {layer(layers.shadow, 'shadow', m.shadow, ORIGIN.shadow)}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transformOrigin: ORIGIN.body }, m.body]}>
        {layers.back.map((xml, i) => layer(xml, `back-${i}`))}
        {layer(layers.body, 'body')}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transformOrigin: ORIGIN.head }, m.head]}>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transformOrigin: ORIGIN.head }, talk]}>
            <SvgXml xml={layers.head} width={w} height={size} />
            {layer(layers.eyes, 'eyes', m.eyes, ORIGIN.eyes)}
            {mouth ? (
              <View pointerEvents="none" style={StyleSheet.absoluteFill} testID={`mascot-mouth-${mouth}`}>
                <SvgXml xml={MOUTHS[mouth]} width={w} height={size} />
              </View>
            ) : null}
            {hat ? (
              <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="mascot-hat">
                <SvgXml xml={SANTA_HAT} width={w} height={size} />
              </View>
            ) : null}
          </Animated.View>
        </Animated.View>
        {layer(layers.props, 'props')}
        {layers.front.map((xml, i) => layer(xml, `front-${i}`, i === 0 ? m.frontA : m.frontB, i === 0 ? originA : ORIGIN.right))}
        {layer(layers.extras, 'extras', m.extras, pose === 'think' ? ORIGIN.question : ORIGIN.sparks)}
      </Animated.View>
    </View>
  );

  const description = label ?? `Mascote da Kivo Lab ${poseLabel[pose]}`;

  return (
    <Animated.View entering={animate ? FadeInDown.duration(320) : undefined} style={style}>
      {interactive ? (
        <Pressable
          accessibilityRole="imagebutton"
          accessibilityLabel={description}
          accessibilityHint="Toque para o mascote reagir"
          testID="mascot"
          onPress={() => {
            haptic.tap();
            m.react();
            setReacting(true);
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(() => setReacting(false), 1200);
          }}>
          {figure}
        </Pressable>
      ) : (
        <View accessible accessibilityRole="image" accessibilityLabel={description} testID="mascot">
          {figure}
        </View>
      )}
    </Animated.View>
  );
}

type HeadProps = {
  face?: MascotFace;
  size?: number;
  label?: string;
  /** Gorro de Natal no avatar. */
  hat?: boolean;
  style?: ViewStyle;
};

/** Só a cabeça: avatar, feedback e avisos. Funciona bem de 28 a 96 pt. */
export function MascotHead({ face = 'happy', size = 48, label, hat = false, style }: HeadProps) {
  const xml = useMemo(() => mascotSvg({ headOnly: true, face }), [face]);
  const w = size * MASCOT_RATIO.head;
  return (
    <View
      accessible={!!label}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      importantForAccessibility={label ? 'auto' : 'no-hide-descendants'}
      style={[{ width: w, height: size }, style]}>
      <SvgXml xml={xml} width={w} height={size} />
      {hat ? (
        <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="mascot-head-hat">
          <SvgXml xml={SANTA_HAT_HEAD} width={w} height={size} />
        </View>
      ) : null}
    </View>
  );
}

type TipProps = {
  /** Texto com a mesma marcação das aulas (`código`, [[termo]]). */
  text: string;
  face?: MascotFace;
  size?: number;
  /** Ajustes de leitura (texto maior / leitura facilitada). */
  textStyle?: TextStyle;
  /** Ações dentro do balão (ex.: "Ouvir"). */
  children?: ReactNode;
  testID?: string;
};

/** O mascote orientando: cabeça + balão de fala. Use para dicas e instruções, não para enfeite. */
export function MascotTip({ text, face = 'happy', size = 48, textStyle, children, testID }: TipProps) {
  const { c } = useTheme();
  return (
    <Animated.View entering={FadeIn.duration(260)} style={styles.tip} testID={testID}>
      <MascotHead face={face} size={size} />
      <View style={[styles.bubble, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={[styles.tail, { backgroundColor: c.surface, borderColor: c.border }]} />
        <RichText variant="callout" source={text} style={textStyle} />
        {children ? <View style={styles.actions}>{children}</View> : null}
      </View>
    </Animated.View>
  );
}

/** Só o balão de fala, com a ponta para cima: para quando o mascote já está logo acima. */
export function SpeechBubble({
  text,
  textStyle,
  children,
  testID,
}: {
  text: string;
  textStyle?: TextStyle;
  children?: ReactNode;
  testID?: string;
}) {
  const { c } = useTheme();
  return (
    <Animated.View entering={FadeIn.duration(260)} style={[styles.bubbleFree, { backgroundColor: c.surface, borderColor: c.border }]} testID={testID}>
      <View style={[styles.tail, styles.tailUp, { backgroundColor: c.surface, borderColor: c.border }]} />
      <RichText variant="callout" source={text} style={textStyle} />
      {children ? <View style={styles.actions}>{children}</View> : null}
    </Animated.View>
  );
}

type SayProps = {
  text: string;
  pose?: MascotPose;
  face?: MascotFace;
  /** Altura do mascote em pt. */
  size?: number;
  textStyle?: TextStyle;
  children?: ReactNode;
  testID?: string;
};

/**
 * Mascote de corpo inteiro falando: abertura e fechamento de aulas, cabeçalhos
 * de seções importantes. Para dicas curtas, prefira `MascotTip`.
 */
export function MascotSay({ text, pose = 'point', face, size = 116, textStyle, children, testID }: SayProps) {
  const { c } = useTheme();
  return (
    <Animated.View entering={FadeIn.duration(260)} style={styles.say} testID={testID}>
      <Mascot pose={pose} face={face} size={size} animate={false} />
      <View style={[styles.bubble, styles.sayBubble, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={[styles.tail, styles.sayTail, { backgroundColor: c.surface, borderColor: c.border }]} />
        <RichText variant="callout" source={text} style={textStyle} />
        {children ? <View style={styles.actions}>{children}</View> : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  say: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  sayBubble: { borderBottomLeftRadius: radius.lg },
  sayTail: { bottom: undefined, top: '45%' },
  tip: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  bubble: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.lg,
    borderBottomLeftRadius: radius.xs,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm },
  // Balão solto (coluna): cresce com o texto, sem o flex: 1 do balão em linha.
  bubbleFree: { borderWidth: 1, borderRadius: radius.lg, paddingHorizontal: space.lg, paddingVertical: space.md },
  tailUp: { left: '50%', bottom: undefined, top: -7, marginLeft: -6, borderLeftWidth: 1, borderTopWidth: 1, borderBottomWidth: 0 },
  tail: {
    position: 'absolute',
    left: -6,
    bottom: 10,
    width: 12,
    height: 12,
    borderLeftWidth: 1,
    borderBottomWidth: 1,
    transform: [{ rotate: '45deg' }],
  },
});
