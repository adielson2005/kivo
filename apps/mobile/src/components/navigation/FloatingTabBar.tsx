import type { LucideIcon } from 'lucide-react-native';
import { createContext, type ReactNode, useContext, useEffect } from 'react';
import { Platform, Pressable, type PressableProps, StyleSheet, View, type ViewProps } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/ui/Avatar';
import { type Glide, GlidePill, useGlide, usePressScale } from '@/components/ui/glide';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';

/**
 * Barra inferior flutuante (celular e tablet), no estilo do iPhone: uma pílula de vidro escuro
 * (ou vidro branco, no tema claro) solta da borda, só com ícones. A aba ativa ganha uma pílula mais
 * clara que desliza até ela com mola e "estica" no caminho; o ícone encolhe ao tocar e dá um
 * pulinho ao ser escolhido. Com "reduzir movimento", tudo muda sem animação.
 */

export const BAR_HEIGHT = 64;
const PAD = 6;
const SIDE = 16;

/** Distância da barra até a borda de baixo da tela. */
export function useBarBottom() {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom - 6, 12);
}

/** Quanto do conteúdo a barra cobre: altura + distância da borda + uma folga. */
export function useBarInset() {
  return BAR_HEIGHT + useBarBottom() + 16;
}

/** As abas são filhas do TabList (expo-router/ui): a pílula chega a elas por contexto. */
export const GlideContext = createContext<Glide | null>(null);

/**
 * Claro: vidro branco, quase opaco (combina com o fundo branco). O "vidro" vem do brilho na
 * borda de cima, do degradê suave e da sombra — não da transparência. A pílula ativa é uma
 * lente clara com o mesmo brilho. Escuro: vidro escuro translúcido.
 */
function usePalette() {
  const { scheme, c } = useTheme();
  const dark = scheme === 'dark';
  return {
    dark,
    bar: dark ? 'rgba(22,23,26,0.86)' : 'rgba(255,255,255,0.96)',
    barSheen: 'linear-gradient(180deg, rgba(255,255,255,1) 0%, rgba(248,249,251,0.97) 100%)',
    edge: dark ? 'rgba(255,255,255,0.10)' : 'rgba(15,23,42,0.07)',
    pill: dark ? 'rgba(255,255,255,0.16)' : '#EEF0F4',
    pillSheen: 'linear-gradient(180deg, #F6F7F9 0%, #E9ECF1 100%)',
    pillEdge: dark ? 'transparent' : 'rgba(15,23,42,0.05)',
    pillShadow: dark
      ? undefined
      : 'inset 0 1px 0 rgba(255,255,255,0.95), inset 0 -1px 0 rgba(15,23,42,0.04), 0 1px 3px rgba(15,23,42,0.08)',
    active: c.text,
    idle: dark ? 'rgba(255,255,255,0.92)' : c.text,
    shadow: dark
      ? '0 10px 30px rgba(0,0,0,0.55), 0 1px 0 rgba(255,255,255,0.06) inset'
      : 'inset 0 1px 0 rgba(255,255,255,1), 0 12px 32px rgba(20,24,40,0.12), 0 2px 8px rgba(20,24,40,0.06)',
  };
}

export function FloatingTabBar({ children, style, ...props }: ViewProps & { children: ReactNode }) {
  const p = usePalette();
  const bottom = useBarBottom();
  const glide = useGlide({ depth: 0.14, stretch: 1 });

  return (
    // O TabList injeta `flexDirection: 'row'` em `style`; o posicionamento vem depois.
    <View pointerEvents="box-none" style={[style, styles.dock, { bottom }]}>
      <View
        {...props}
        accessibilityRole="tablist"
        style={[
          styles.bar,
          { backgroundColor: p.bar, borderColor: p.edge, boxShadow: p.shadow },
          Platform.OS === 'web'
            ? ({ backdropFilter: 'blur(24px) saturate(180%)', ...(p.dark ? null : { backgroundImage: p.barSheen }) } as object)
            : null,
        ]}>
        <GlidePill
          glide={glide}
          style={[
            styles.pill,
            { backgroundColor: p.pill, borderColor: p.pillEdge, boxShadow: p.pillShadow },
            Platform.OS === 'web' && !p.dark ? ({ backgroundImage: p.pillSheen } as object) : null,
          ]}
        />
        <GlideContext.Provider value={glide}>{children}</GlideContext.Provider>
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
  const glide = useContext(GlideContext);
  const press = usePressScale(0.84);
  const lift = useSharedValue(0);

  // Ficou ativa: a pílula vem até aqui e o ícone dá um pulinho.
  useEffect(() => {
    if (!focused) return;
    glide?.select(label);
    if (!reduceMotion) {
      lift.set(withSequence(withTiming(-3, { duration: 110 }), withSpring(0, { damping: 9, stiffness: 300 })));
    }
  }, [focused, glide, label, reduceMotion, lift]);

  const liftStyle = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }] }));
  const size = 27;
  const color = focused ? p.active : p.idle;

  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      onLayout={(e) => {
        glide?.measure(label, e.nativeEvent.layout);
        onLayout?.(e);
      }}
      onPressIn={(e) => {
        press.onPressIn();
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        press.onPressOut();
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (!focused) haptic.tap();
        onPress?.(e);
      }}
      style={styles.item}>
      <Animated.View style={press.style}>
        <Animated.View style={liftStyle}>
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
    borderRadius: (BAR_HEIGHT - PAD * 2) / 2,
    borderWidth: StyleSheet.hairlineWidth,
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
