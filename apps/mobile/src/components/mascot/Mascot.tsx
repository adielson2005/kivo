import { type ReactNode, useMemo } from 'react';
import { StyleSheet, type TextStyle, View, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';

import { RichText } from '@/components/learning/RichText';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { MASCOT_RATIO, type MascotFace, type MascotPose, mascotSvg } from './mascotSvg';

export type { MascotFace, MascotPose };

const poseLabel: Record<MascotPose, string> = {
  thumbsUp: 'fazendo sinal de positivo',
  celebrate: 'comemorando',
  think: 'pensando',
  point: 'apontando uma dica',
  laptop: 'estudando no notebook',
};

type MascotProps = {
  pose?: MascotPose;
  face?: MascotFace;
  /** Altura em pt. */
  size?: number;
  label?: string;
  animate?: boolean;
  style?: ViewStyle;
};

/** Mascote oficial da Kivo Lab, corpo inteiro. */
export function Mascot({ pose = 'thumbsUp', face, size = 140, label, animate = true, style }: MascotProps) {
  const xml = useMemo(() => mascotSvg({ pose, face }), [pose, face]);
  return (
    <Animated.View
      entering={animate ? FadeInDown.duration(320) : undefined}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label ?? `Mascote da Kivo Lab ${poseLabel[pose]}`}
      style={style}>
      <SvgXml xml={xml} width={size * MASCOT_RATIO.full} height={size} />
    </Animated.View>
  );
}

type HeadProps = { face?: MascotFace; size?: number; label?: string; style?: ViewStyle };

/** Só a cabeça: avatar, feedback e avisos. Funciona bem de 28 a 96 pt. */
export function MascotHead({ face = 'happy', size = 48, label, style }: HeadProps) {
  const xml = useMemo(() => mascotSvg({ headOnly: true, face }), [face]);
  return (
    <View
      accessible={!!label}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      importantForAccessibility={label ? 'auto' : 'no-hide-descendants'}
      style={style}>
      <SvgXml xml={xml} width={size * MASCOT_RATIO.head} height={size} />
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
