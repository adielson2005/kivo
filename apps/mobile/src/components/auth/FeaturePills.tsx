import { BadgeCheck, Clock3, Gamepad2, type LucideIcon, Timer } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import { games } from '@/content/games';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { useTheme } from '@/theme/ThemeProvider';
import { palette, radius, space } from '@/theme/tokens';

/** Testes: sem laços (ver jest.setup.js). */
const STATIC = (globalThis as { __KIVO_STATIC_MASCOT__?: boolean }).__KIVO_STATIC_MASCOT__ === true;

export type Feature = { id: string; icon: LucideIcon; label: string; tip: string };

const playable = games.filter((g) => g.status === 'available').length;

/** O que a Kivo Lab oferece, em pílulas tocáveis: o mascote explica cada uma. */
export const FEATURES: Feature[] = [
  { id: 'aulas', icon: Clock3, label: 'Aulas de 5 min', tip: 'Aulas curtinhas: dá para aprender algo novo no intervalo do café.' },
  { id: 'jogos', icon: Gamepad2, label: `${playable} mini-jogos`, tip: `São ${playable} mini-jogos para treinar lógica, código e vocabulário — jogando!` },
  { id: 'provas', icon: Timer, label: 'Provas sem relógio', tip: 'Nas provas não tem cronômetro: cada resposta vem com explicação.' },
  { id: 'gratis', icon: BadgeCheck, label: 'Grátis no essencial', tip: 'Os fundamentos são grátis, para sempre. Sem cartão de crédito.' },
];

type Props = {
  onPick: (feature: Feature) => void;
  /** A pílula que o mascote está explicando agora. */
  active?: string | null;
  /** Posições soltas (flutuando nas laterais do desktop) em vez de uma fileira. */
  spots?: ViewStyle[];
};

/** Fileira de pílulas (celular e tablet) ou pílulas flutuando nas laterais (desktop). */
export function FeaturePills({ onPick, active, spots }: Props) {
  if (spots) {
    return (
      <>
        {FEATURES.map((f, i) => (
          <View key={f.id} style={[styles.spot, spots[i]]} pointerEvents="box-none">
            <Pill feature={f} active={active === f.id} onPick={onPick} order={i} float />
          </View>
        ))}
      </>
    );
  }
  return (
    <View style={styles.row} accessibilityLabel="O que você encontra na Kivo Lab">
      {FEATURES.map((f, i) => (
        <Pill key={f.id} feature={f} active={active === f.id} onPick={onPick} order={i} />
      ))}
    </View>
  );
}

function Pill({ feature, active, onPick, order, float = false }: { feature: Feature; active: boolean; onPick: (f: Feature) => void; order: number; float?: boolean }) {
  const { reduceMotion } = useTheme();
  const live = !reduceMotion && !STATIC;
  const bob = useSharedValue(0.5);
  const pop = useSharedValue(1);

  // Flutua devagar (desktop), cada uma no seu tempo.
  useEffect(() => {
    cancelAnimation(bob);
    if (!live || !float) return;
    bob.value = 0;
    bob.value = withDelay(order * 450, withRepeat(withTiming(1, { duration: 3200 + order * 300, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(bob);
  }, [live, float, order, bob]);

  // Tocou: dá um pulinho.
  useEffect(() => {
    if (!active || !live) return;
    pop.value = withSequence(withTiming(1.12, { duration: 120 }), withSpring(1, { damping: 8, stiffness: 260 }));
  }, [active, live, pop]);

  const motion = useAnimatedStyle(() => ({ transform: [{ translateY: float ? (bob.value * 2 - 1) * 7 : 0 }, { scale: pop.value }] }));
  const Icon = feature.icon;
  return (
    <Animated.View entering={FadeIn.delay(700 + order * 120).duration(500)} style={motion}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={feature.label}
        accessibilityHint="O mascote conta mais sobre isso"
        accessibilityState={{ selected: active }}
        testID={`login-feature-${feature.id}`}
        onPress={() => {
          haptic.tap();
          onPick(feature);
        }}
        style={(s) => [
          styles.pill,
          active ? styles.pillActive : null,
          (s.pressed || isHovered(s)) && !active ? styles.pillHover : null,
          { transform: [{ translateY: isHovered(s) ? -2 : 0 }] },
        ]}>
        <Icon size={15} color={active ? palette.navy900 : palette.orange400} strokeWidth={2.5} />
        <Text variant="caption" color={active ? palette.navy900 : palette.ivory100}>
          {feature.label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm },
  spot: { position: 'absolute' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    minHeight: 40,
    paddingHorizontal: space.md + 2,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(127, 162, 255, 0.35)',
    backgroundColor: 'rgba(19, 33, 74, 0.72)',
  },
  pillHover: { borderColor: palette.orange400, backgroundColor: 'rgba(30, 48, 99, 0.9)' },
  pillActive: { borderColor: palette.orange400, backgroundColor: palette.orange400, boxShadow: '0px 8px 22px rgba(255, 122, 47, 0.4)' },
});
