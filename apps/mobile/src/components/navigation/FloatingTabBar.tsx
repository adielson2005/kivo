import type { LucideIcon } from 'lucide-react-native';
import { createContext, type ReactNode, useContext, useEffect, useRef } from 'react';
import { type LayoutRectangle, Platform, Pressable, type PressableProps, StyleSheet, View, type ViewProps } from 'react-native';
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/ui/Avatar';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';

/**
 * Barra inferior flutuante (celular e tablet), no estilo do iPhone: uma pílula de vidro escuro
 * (ou claro, no tema claro) solta da borda, só com ícones. A aba ativa ganha uma pílula mais
 * clara que desliza até ela com mola e "estica" no caminho; o ícone encolhe ao tocar e dá um
 * pulinho ao ser escolhido. Com "reduzir movimento", tudo muda sem animação.
 */

export const BAR_HEIGHT = 64;
const PAD = 6;
const SIDE = 16;
const SPRING = { damping: 19, stiffness: 230, mass: 0.9 } as const;

/** Distância da barra até a borda de baixo da tela. */
export function useBarBottom() {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom - 6, 12);
}

/** Quanto do conteúdo a barra cobre: altura + distância da borda + uma folga. */
export function useBarInset() {
  return BAR_HEIGHT + useBarBottom() + 16;
}

type Pill = { x: SharedValue<number>; w: SharedValue<number>; squash: SharedValue<number>; ready: SharedValue<number> };
const PillContext = createContext<Pill | null>(null);

function usePalette() {
  const { scheme, c } = useTheme();
  const dark = scheme === 'dark';
  return {
    bar: dark ? 'rgba(22,23,26,0.86)' : 'rgba(255,255,255,0.84)',
    edge: dark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)',
    pill: dark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.065)',
    active: c.text,
    idle: dark ? 'rgba(255,255,255,0.92)' : c.text,
    shadow: dark ? '0 10px 30px rgba(0,0,0,0.55), 0 1px 0 rgba(255,255,255,0.06) inset' : '0 10px 30px rgba(20,24,40,0.16), 0 2px 6px rgba(20,24,40,0.06)',
  };
}

export function FloatingTabBar({ children, style, ...props }: ViewProps & { children: ReactNode }) {
  const p = usePalette();
  const bottom = useBarBottom();
  const pill: Pill = {
    x: useSharedValue(0),
    w: useSharedValue(0),
    squash: useSharedValue(1),
    ready: useSharedValue(0),
  };
  const indicator = useAnimatedStyle(() => ({
    opacity: pill.ready.value,
    width: pill.w.value,
    transform: [{ translateX: pill.x.value }, { scaleY: pill.squash.value }, { scaleX: 2 - pill.squash.value }],
  }));

  return (
    // O TabList injeta `flexDirection: 'row'` em `style`; o posicionamento vem depois.
    <View pointerEvents="box-none" style={[style, styles.dock, { bottom }]}>
      <View
        {...props}
        accessibilityRole="tablist"
        style={[
          styles.bar,
          { backgroundColor: p.bar, borderColor: p.edge, boxShadow: p.shadow },
          Platform.OS === 'web' ? ({ backdropFilter: 'blur(22px) saturate(180%)' } as object) : null,
        ]}>
        <Animated.View pointerEvents="none" style={[styles.pill, { backgroundColor: p.pill }, indicator]} />
        <PillContext.Provider value={pill}>{children}</PillContext.Provider>
      </View>
    </View>
  );
}

type ItemProps = Omit<PressableProps, 'children'> & {
  icon: LucideIcon | 'avatar';
  label: string;
  focused: boolean;
};

export function FloatingTabItem({ icon, label, focused, onPress, onPressIn, onPressOut, onLayout, ...props }: ItemProps) {
  const { reduceMotion } = useTheme();
  const p = usePalette();
  const pill = useContext(PillContext);
  const box = useRef<LayoutRectangle | null>(null);
  const scale = useSharedValue(1);
  const lift = useSharedValue(0);

  const moveHere = (animate: boolean) => {
    const b = box.current;
    if (!pill || !b) return;
    const x = b.x;
    const w = b.width;
    if (!animate || reduceMotion || pill.ready.get() === 0) {
      pill.x.set(x);
      pill.w.set(w);
      pill.ready.set(1);
      return;
    }
    pill.x.set(withSpring(x, SPRING));
    pill.w.set(withSpring(w, SPRING));
    // Vidro líquido: a pílula achata e estica no meio do caminho e volta ao chegar.
    pill.squash.set(withSequence(withTiming(0.86, { duration: 120 }), withSpring(1, { damping: 11, stiffness: 260 })));
  };

  // Ficou ativa: a pílula vem até aqui e o ícone dá um pulinho.
  useEffect(() => {
    if (!focused) return;
    moveHere(true);
    if (!reduceMotion) {
      lift.set(withSequence(withTiming(-3, { duration: 110 }), withSpring(0, { damping: 9, stiffness: 300 })));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused]);

  const iconStyle = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }, { scale: scale.value }] }));
  const size = 27;
  const color = focused ? p.active : p.idle;

  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      onLayout={(e) => {
        box.current = e.nativeEvent.layout;
        if (focused) moveHere(false);
        onLayout?.(e);
      }}
      onPressIn={(e) => {
        if (!reduceMotion) scale.set(withSpring(0.84, { damping: 15, stiffness: 420 }));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(withSpring(1, { damping: 10, stiffness: 280 }));
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (!focused) haptic.tap();
        onPress?.(e);
      }}
      style={styles.item}>
      <Animated.View style={iconStyle}>
        {icon === 'avatar' ? (
          <View style={styles.avatar}>
            <Avatar size={32} />
          </View>
        ) : (
          (() => {
            const Icon = icon;
            return <Icon size={size} color={color} strokeWidth={focused ? 2.5 : 2} />;
          })()
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dock: {
    position: 'absolute',
    left: SIDE,
    right: SIDE,
    alignItems: 'center',
    flexDirection: 'column',
  },
  bar: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 520,
    height: BAR_HEIGHT,
    padding: PAD,
    borderRadius: BAR_HEIGHT / 2,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pill: {
    position: 'absolute',
    left: 0,
    top: PAD,
    bottom: PAD,
    borderRadius: (BAR_HEIGHT - PAD * 2) / 2,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
