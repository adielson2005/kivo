import { useRouter } from 'expo-router';
import { TabList, type TabListProps, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { BookOpen, ChevronRight, CircleUserRound, Compass, Crown, House, LibraryBig, type LucideIcon } from 'lucide-react-native';
import { useContext, useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { KivoLogo } from '@/components/brand/Logo';
import { FloatingTabBar, FloatingTabItem, GlideContext, useBarInset } from '@/components/navigation/FloatingTabBar';
import { Avatar } from '@/components/ui/Avatar';
import { GlidePill, useGlide, usePressScale } from '@/components/ui/glide';
import { ProgressBar } from '@/components/ui/Progress';
import { Text } from '@/components/ui/Text';
import { useLayout } from '@/hooks/useLayout';
import { TabBarInsetContext } from '@/hooks/useTabBarInset';
import { useStats } from '@/hooks/useTrack';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { paidPlansOpen } from '@/services/config';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, size, space } from '@/theme/tokens';

type Placement = 'bottom' | 'side';

/**
 * Navegação principal (seção 8): Início, Aprender, Explorar, Biblioteca, Perfil.
 * Celular e tablet: barra inferior flutuante (pílula, só ícones), ao alcance do polegar.
 * Desktop (≥ 1024): menu lateral fixo, como em produtos web.
 * A aba ativa é marcada pelo laranja da marca — "você está aqui".
 */
const tabs = [
  { name: 'index', href: '/', icon: House, label: 'Início' },
  { name: 'learn', href: '/learn', icon: BookOpen, label: 'Aprender' },
  { name: 'explore', href: '/explore', icon: Compass, label: 'Explorar' },
  { name: 'library', href: '/library', icon: LibraryBig, label: 'Biblioteca' },
  { name: 'profile', href: '/profile', icon: CircleUserRound, label: 'Perfil', avatar: true },
] as const;

export default function TabsLayout() {
  const { desktop } = useLayout();
  const placement: Placement = desktop ? 'side' : 'bottom';
  const Nav = desktop ? Sidebar : FloatingTabBar;
  const barInset = useBarInset();
  return (
    <TabBarInsetContext.Provider value={desktop ? 0 : barInset}>
      {/* row-reverse: no desktop o menu (TabList) fica à esquerda do conteúdo. */}
      <Tabs style={[styles.root, { flexDirection: desktop ? 'row-reverse' : 'column' }]}>
        <TabSlot style={styles.slot} />
        <TabList asChild>
          {/* O expo-router/ui descobre as abas lendo os TabTrigger na árvore JSX:
              eles precisam aparecer aqui, como filhos, e não dentro de outro componente. */}
          <Nav>
            {tabs.map((t) => (
              <TabTrigger key={t.name} name={t.name} href={t.href} asChild>
                <TabButton icon={t.icon} label={t.label} placement={placement} avatar={'avatar' in t} />
              </TabTrigger>
            ))}
          </Nav>
        </TabList>
      </Tabs>
    </TabBarInsetContext.Provider>
  );
}

function Sidebar({ children, style, ...props }: TabListProps) {
  const { c, e } = useTheme();
  const router = useRouter();
  const stats = useStats();
  // A mesma pílula da barra do celular, aqui na vertical: o fundo e o traço laranja deslizam juntos.
  const glide = useGlide({ axis: 'y', depth: 0.04, stretch: 1.5 });
  return (
    // O TabList injeta `flexDirection: 'row'` em `style`; aqui ele vem primeiro para o menu ficar em coluna.
    <View {...props} accessibilityRole="tablist" style={[style, styles.sidebar, { backgroundColor: c.tabBar, borderRightColor: c.border }]}>
      <View style={styles.sideLogo}>
        <KivoLogo height={30} />
      </View>
      <View style={styles.sideNav}>
        <GlidePill glide={glide} style={[styles.sidePill, { backgroundColor: c.surfaceMuted }]}>
          <View style={[styles.sideMark, { backgroundColor: c.accent }]} />
        </GlidePill>
        <GlideContext.Provider value={glide}>{children}</GlideContext.Provider>
      </View>

      <View style={styles.sideFooter}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Nível ${stats.level.level}, ${stats.xp} XP. Abrir perfil`}
          onPress={() => router.push('/profile')}
          style={(s) => [
            styles.sideCard,
            {
              backgroundColor: isHovered(s) || s.pressed ? c.surfaceMuted : c.surface,
              borderColor: c.border,
              boxShadow: e.card,
            },
          ]}>
          <Avatar size={40} />
          <View style={styles.flex}>
            <Text variant="bodyStrong">Nível {stats.level.level}</Text>
            <Text variant="small" color="textMuted">
              {stats.xp} XP · {stats.streak} {stats.streak === 1 ? 'dia' : 'dias'} seguidos
            </Text>
            <View style={styles.sideBar}>
              <ProgressBar value={stats.level.progress} height={5} color={c.accent} label="Progresso do nível" />
            </View>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/plans')}
          style={(s) => [styles.planLink, (isHovered(s) || s.pressed) && { backgroundColor: c.surfaceMuted }]}>
          <Crown size={16} color={c.textMuted} />
          <Text variant="caption" color="textMuted" style={styles.flex}>
            {paidPlansOpen() ? 'Plano Free · ver planos' : 'Plano Free'}
          </Text>
          <ChevronRight size={16} color={c.textSubtle} />
        </Pressable>
      </View>
    </View>
  );
}

type TabButtonProps = TabTriggerSlotProps & {
  icon: LucideIcon;
  label: string;
  placement: Placement;
  /** Na barra inferior, a aba mostra a foto da pessoa no lugar do ícone. */
  avatar?: boolean;
};

// `ref` fica de fora: o Slot do expo-router/ui encaminha a referência sozinho.
function TabButton({ icon: Icon, label, placement, avatar, isFocused, onPress, ref: _ref, ...props }: TabButtonProps) {
  if (placement === 'bottom') {
    return <FloatingTabItem {...props} onPress={onPress} icon={avatar ? 'avatar' : Icon} label={label} focused={!!isFocused} />;
  }
  return <SideTab {...props} icon={Icon} label={label} focused={!!isFocused} onPress={onPress} />;
}

type SideTabProps = Omit<TabTriggerSlotProps, 'isFocused' | 'ref'> & { icon: LucideIcon; label: string; focused: boolean };

function SideTab({ icon: Icon, label, focused, onPress, onLayout, ...props }: SideTabProps) {
  const { c } = useTheme();
  const glide = useContext(GlideContext);
  const press = usePressScale(0.97);
  useEffect(() => {
    if (focused) glide?.select(label);
  }, [focused, glide, label]);
  return (
    <Pressable
      {...props}
      onLayout={(e) => {
        glide?.measure(label, e.nativeEvent.layout);
        onLayout?.(e);
      }}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      onPress={(e) => {
        if (!focused) haptic.tap();
        onPress?.(e);
      }}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      style={(s) => [styles.sideTab, !focused && (isHovered(s) || s.pressed) && { backgroundColor: c.bgSubtle }]}>
      <Animated.View style={[styles.sideRow, press.style]}>
        <Icon size={size.icon} color={focused ? c.text : c.textMuted} strokeWidth={focused ? 2.3 : 1.9} />
        <Text variant={focused ? 'bodyStrong' : 'body'} color={focused ? c.text : c.textMuted} numberOfLines={1} maxFontSizeMultiplier={1.4}>
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  slot: { flex: 1 },
  flex: { flex: 1 },
  sidebar: {
    flexDirection: 'column',
    justifyContent: 'flex-start',
    width: size.sidebarWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: space.lg,
    paddingTop: space['2xl'],
    paddingBottom: space.xl,
  },
  sideLogo: { paddingHorizontal: space.sm, marginBottom: space['2xl'] },
  sideNav: { gap: space.xs },
  sideTab: { minHeight: size.touch, justifyContent: 'center', paddingHorizontal: space.md, borderRadius: radius.md },
  sideRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  sidePill: { borderRadius: radius.md },
  sideMark: { position: 'absolute', left: -space.lg, top: 12, bottom: 12, width: 3, borderTopRightRadius: 3, borderBottomRightRadius: 3 },
  sideFooter: { marginTop: 'auto', gap: space.sm },
  sideCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  sideBar: { marginTop: space.xs },
  planLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 40,
    paddingHorizontal: space.md,
    borderRadius: radius.sm,
  },
});
