import { useEffect } from 'react';
import {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { type MascotPose, SHOULDER } from './mascotSvg';

const W = 200;
const H = 240;
/** Pivô em porcentagem da caixa (as camadas usam o mesmo viewBox 200×240). */
const at = (x: number, y: number) => `${((x / W) * 100).toFixed(2)}% ${((y / H) * 100).toFixed(2)}%`;

export const ORIGIN = {
  /** Pés: o corpo estica e encolhe a partir do chão. */
  body: at(100, 228),
  shadow: at(100, 232),
  /** Pescoço: a cabeça balança em volta dele. */
  head: at(100, 140),
  eyes: at(100, 96),
  left: at(...SHOULDER.left),
  right: at(...SHOULDER.right),
  sparks: at(166, 22),
  question: at(178, 32),
};

const sine = Easing.inOut(Easing.sin);
const out = Easing.out(Easing.quad);
const pause = (ms: number) => withDelay(ms, withTiming(0, { duration: 1 }));

/**
 * Movimento do mascote de corpo inteiro.
 *
 * Em todas as poses: respira (sobe e desce), balança a cabeça e pisca.
 * Cada pose tem um gesto próprio — acenar, comemorar pulando, apontar,
 * digitar, pensar batendo o dedo no queixo, fazer joinha. Os gestos têm
 * pausas: chamam atenção sem distrair de quem está estudando.
 * Com "reduzir movimento" ligado (`live = false`), fica parado.
 */
export function useMascotMotion(pose: MascotPose, size: number, live: boolean, peek = false) {
  const bob = useSharedValue(0);
  const tilt = useSharedValue(0.5);
  const blink = useSharedValue(0);
  const armA = useSharedValue(0);
  const armB = useSharedValue(0);
  const fx = useSharedValue(0);
  const jump = useSharedValue(0);
  /** Pose "cover": 1 = mãos afastadas, espiando por entre os dedos. */
  const peekV = useSharedValue(peek ? 1 : 0);

  useEffect(() => {
    if (live) peekV.value = withTiming(peek ? 1 : 0, { duration: 260, easing: out });
    else peekV.value = peek ? 1 : 0;
  }, [peek, live, peekV]);

  useEffect(() => {
    const all = [bob, tilt, blink, armA, armB, fx, jump];
    all.forEach(cancelAnimation);
    bob.value = 0;
    tilt.value = 0.5;
    blink.value = 0;
    armA.value = 0;
    armB.value = 0;
    fx.value = 0;
    jump.value = 0;
    if (!live) return;

    bob.value = withRepeat(withTiming(1, { duration: 1700, easing: sine }), -1, true);
    tilt.value = 0;
    tilt.value = withRepeat(withTiming(1, { duration: pose === 'think' ? 2000 : 2800, easing: sine }), -1, true);
    blink.value = withRepeat(withSequence(withDelay(2600, withTiming(1, { duration: 80 })), withTiming(0, { duration: 130 })), -1, false);

    switch (pose) {
      case 'wave':
        armA.value = withRepeat(
          withSequence(
            withTiming(1, { duration: 220, easing: out }),
            withTiming(-1, { duration: 300, easing: sine }),
            withTiming(1, { duration: 300, easing: sine }),
            withTiming(-1, { duration: 300, easing: sine }),
            withTiming(0, { duration: 220, easing: out }),
            pause(1500),
          ),
          -1,
          false,
        );
        break;
      case 'thumbsUp':
        armA.value = withRepeat(
          withSequence(withTiming(1, { duration: 220, easing: out }), withTiming(0, { duration: 340, easing: sine }), pause(1600)),
          -1,
          false,
        );
        break;
      case 'celebrate':
        jump.value = withRepeat(
          withSequence(
            withTiming(1, { duration: 300, easing: out }),
            withTiming(0, { duration: 300, easing: Easing.in(Easing.quad) }),
            pause(450),
          ),
          -1,
          false,
        );
        armA.value = withRepeat(withTiming(1, { duration: 320, easing: sine }), -1, true);
        armB.value = withRepeat(withTiming(1, { duration: 320, easing: sine }), -1, true);
        fx.value = withRepeat(withTiming(1, { duration: 480, easing: sine }), -1, true);
        break;
      case 'point':
        armA.value = withRepeat(
          withSequence(
            withTiming(1, { duration: 240, easing: out }),
            withTiming(0, { duration: 260, easing: sine }),
            withTiming(1, { duration: 240, easing: out }),
            withTiming(0, { duration: 260, easing: sine }),
            pause(1700),
          ),
          -1,
          false,
        );
        break;
      case 'laptop': {
        // Digitando: rajadas curtas, com pausa para "ler a tela".
        const typing = (offset: number) =>
          withDelay(
            offset,
            withRepeat(
              withSequence(
                ...Array.from({ length: 6 }, (_, i) => withTiming(i % 2 === 0 ? 1 : 0, { duration: 150 })),
                pause(900),
              ),
              -1,
              false,
            ),
          );
        armA.value = typing(0);
        armB.value = typing(75);
        break;
      }
      case 'cover':
        // Mãos tremendo de leve, como quem segura a vontade de espiar.
        armA.value = withRepeat(withTiming(1, { duration: 1100, easing: sine }), -1, true);
        armB.value = withDelay(300, withRepeat(withTiming(1, { duration: 1100, easing: sine }), -1, true));
        break;
      case 'think':
        armA.value = withRepeat(
          withSequence(
            withTiming(1, { duration: 200 }),
            withTiming(0, { duration: 200 }),
            withTiming(1, { duration: 200 }),
            withTiming(0, { duration: 200 }),
            pause(1900),
          ),
          -1,
          false,
        );
        fx.value = withRepeat(withTiming(1, { duration: 1300, easing: sine }), -1, true);
        break;
    }
    return () => all.forEach(cancelAnimation);
  }, [pose, live, bob, tilt, blink, armA, armB, fx, jump]);

  const s = size;

  const body = useAnimatedStyle(() => ({
    transform: [{ translateY: -bob.value * 0.018 * s - jump.value * 0.12 * s }, { scaleY: 1 + jump.value * 0.04 }],
  }));

  const shadow = useAnimatedStyle(() => ({
    opacity: 1 - jump.value * 0.5,
    transform: [{ scaleX: 1 - bob.value * 0.06 - jump.value * 0.35 }],
  }));

  const head = useAnimatedStyle(() => {
    const amp = pose === 'think' ? 5 : 2.5;
    const base = pose === 'think' ? 3 : 0;
    return { transform: [{ rotate: `${base + (tilt.value * 2 - 1) * amp}deg` }] };
  });

  const eyes = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 - blink.value * 0.9 }] }));

  const frontA = useAnimatedStyle(() => {
    switch (pose) {
      case 'wave':
        return { transform: [{ rotate: `${armA.value * 18}deg` }] };
      case 'thumbsUp':
        return { transform: [{ rotate: `${-armA.value * 12}deg` }] };
      case 'celebrate':
        return { transform: [{ rotate: `${(armA.value * 2 - 1) * 9}deg` }] };
      case 'point':
        return { transform: [{ translateX: armA.value * 0.03 * s }, { translateY: -armA.value * 0.012 * s }] };
      case 'laptop':
        return { transform: [{ translateY: -armA.value * 0.014 * s }] };
      case 'cover':
        return {
          transform: [
            { translateX: -peekV.value * 0.1 * s },
            { translateY: peekV.value * 0.035 * s },
            { rotate: `${(armA.value * 2 - 1) * 2}deg` },
          ],
        };
      default:
        return { transform: [{ rotate: `${-armA.value * 4}deg` }] };
    }
  });

  const frontB = useAnimatedStyle(() => {
    if (pose === 'celebrate') return { transform: [{ rotate: `${(1 - armB.value * 2) * 9}deg` }] };
    if (pose === 'cover') {
      return {
        transform: [
          { translateX: peekV.value * 0.1 * s },
          { translateY: peekV.value * 0.035 * s },
          { rotate: `${(1 - armB.value * 2) * 2}deg` },
        ],
      };
    }
    return { transform: [{ translateY: -armB.value * 0.014 * s }] };
  });

  const extras = useAnimatedStyle(() => {
    if (pose === 'celebrate') return { opacity: 0.45 + fx.value * 0.55, transform: [{ scale: 0.9 + fx.value * 0.2 }] };
    if (pose === 'think') return { transform: [{ translateY: -fx.value * 0.025 * s }, { rotate: `${(fx.value * 2 - 1) * 7}deg` }] };
    return {};
  });

  /** Reação ao toque: um pulinho (a pose "comemorando" já está pulando). */
  const react = () => {
    if (!live || pose === 'celebrate') return;
    jump.set(
      withSequence(
        withTiming(1, { duration: 240, easing: out }),
        withTiming(0, { duration: 300, easing: Easing.in(Easing.quad) }),
        withTiming(0.2, { duration: 110, easing: out }),
        withTiming(0, { duration: 140 }),
      ),
    );
  };

  return { body, shadow, head, eyes, frontA, frontB, extras, react };
}
