import { type ReactNode, useCallback, useEffect, useRef } from 'react';
import type { LayoutRectangle, StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';

/**
 * Pílula que desliza até o item escolhido — a mesma animação em todas as barras do app (barra
 * inferior, menu lateral, controles segmentados, fases e filtros).
 *
 * - Cada item informa sua posição (`measure`) e a escolha chama `select`.
 * - A pílula vai com mola e "achata e estica" no caminho, como o vidro do iOS.
 * - Com "reduzir movimento", ela muda de lugar sem animação.
 */

const SPRING = { damping: 19, stiffness: 230, mass: 0.9 } as const;

export type GlideOptions = {
  /** Eixo do movimento: a pílula estica nesse eixo e achata no outro. */
  axis?: 'x' | 'y';
  /** Quanto achata no caminho (0 = nada). */
  depth?: number;
  /** Quanto estica no eixo do movimento, em relação ao achatamento. */
  stretch?: number;
};

export function useGlide({ axis = 'x', depth = 0.1, stretch = 0.5 }: GlideOptions = {}) {
  const { reduceMotion } = useTheme();
  const boxes = useRef(new Map<string, LayoutRectangle>());
  const active = useRef<string | null>(null);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const w = useSharedValue(0);
  const h = useSharedValue(0);
  const squash = useSharedValue(1);
  const ready = useSharedValue(0);

  const place = useCallback(
    (key: string, animate: boolean) => {
      const b = boxes.current.get(key);
      if (!b) return;
      if (!animate || reduceMotion || ready.get() === 0) {
        x.set(b.x);
        y.set(b.y);
        w.set(b.width);
        h.set(b.height);
        ready.set(1);
        return;
      }
      x.set(withSpring(b.x, SPRING));
      y.set(withSpring(b.y, SPRING));
      w.set(withSpring(b.width, SPRING));
      h.set(withSpring(b.height, SPRING));
      if (depth > 0) {
        squash.set(withSequence(withTiming(1 - depth, { duration: 120 }), withSpring(1, { damping: 11, stiffness: 260 })));
      }
    },
    [reduceMotion, depth, x, y, w, h, squash, ready],
  );

  /** O item `key` passa a ser o escolhido. */
  const select = useCallback(
    (key: string, animate = true) => {
      if (active.current === key && animate) return;
      active.current = key;
      place(key, animate);
    },
    [place],
  );

  /** Posição do item (do `onLayout`). Se ele é o escolhido, a pílula se ajusta sem animar. */
  const measure = useCallback(
    (key: string, box: LayoutRectangle) => {
      boxes.current.set(key, box);
      if (active.current === key) place(key, false);
    },
    [place],
  );

  const pillStyle = useAnimatedStyle(() => {
    const s = squash.value;
    const long = 1 + (1 - s) * stretch;
    return {
      position: 'absolute',
      left: 0,
      top: 0,
      opacity: ready.value,
      width: w.value,
      height: h.value,
      transform: [
        { translateX: x.value },
        { translateY: y.value },
        { scaleX: axis === 'x' ? long : s },
        { scaleY: axis === 'x' ? s : long },
      ],
    };
  });

  return { select, measure, pillStyle };
}

export type Glide = ReturnType<typeof useGlide>;

/** A pílula vai até `key` sempre que ele muda. */
export function useGlideTo(key: string | null, options?: GlideOptions) {
  const glide = useGlide(options);
  const { select } = glide;
  useEffect(() => {
    if (key != null) select(key);
  }, [key, select]);
  return glide;
}

/** A pílula em si (fica atrás dos itens: coloque-a como primeiro filho do trilho). */
export function GlidePill({ glide, style, children }: { glide: Glide; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  return (
    <Animated.View pointerEvents="none" style={[style, glide.pillStyle]}>
      {children}
    </Animated.View>
  );
}

/** Toque com mola: o conteúdo encolhe ao apertar e volta ao soltar. */
export function usePressScale(to = 0.94) {
  const { reduceMotion } = useTheme();
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return {
    style,
    onPressIn: () => {
      if (!reduceMotion) scale.set(withSpring(to, { damping: 15, stiffness: 420 }));
    },
    onPressOut: () => {
      scale.set(withSpring(1, { damping: 10, stiffness: 280 }));
    },
  };
}
