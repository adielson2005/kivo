import { useRouter } from 'expo-router';
import { TabList, type TabListProps, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { BookOpen, ChevronRight, CircleUserRound, Compass, Crown, House, LibraryBig, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KivoLogo } from '@/components/brand/Logo';
import { MascotHead } from '@/components/mascot/Mascot';
import { ProgressBar } from '@/components/ui/Progress';
import { Text } from '@/components/ui/Text';
import { useLayout } from '@/hooks/useLayout';
import { useStats } from '@/hooks/useTrack';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, size, space } from '@/theme/tokens';

type Placement = 'bottom' | 'side';

/**
 * Navegação principal (seção 8): Início, Aprender, Explorar, Biblioteca, Perfil.
 * Celular e tablet: barra inferior, ao alcance do polegar.
 * Desktop (≥ 1024): menu lateral fixo, como em produtos web.
 * A aba ativa é marcada pelo laranja da marca — "você está aqui".
 */
const tabs = [
  { name: 'index', href: '/', icon: House, label: 'Início' },
  { name: 'learn', href: '/learn', icon: BookOpen, label: 'Aprender' },
  { name: 'explore', href: '/explore', icon: Compass, label: 'Explorar' },
  { name: 'library', href: '/library', icon: LibraryBig, label: 'Biblioteca' },
  { name: 'profile', href: '/profile', icon: CircleUserRound, label: 'Perfil' },
] as const;

export default function TabsLayout() {
  const { desktop } = useLayout();
  const placement: Placement = desktop ? 'side' : 'bottom';
  const Nav = desktop ? Sidebar : TabBar;
  return (
    // row-reverse: no desktop o menu (TabList) fica à esquerda do conteúdo.
    <Tabs style={[styles.root, { flexDirection: desktop ? 'row-reverse' : 'column' }]}>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        {/* O expo-router/ui descobre as abas lendo os TabTrigger na árvore JSX:
            eles precisam aparecer aqui, como filhos, e não dentro de outro componente. */}
        <Nav>
          {tabs.map((t) => (
            <TabTrigger key={t.name} name={t.name} href={t.href} asChild>
              <TabButton icon={t.icon} label={t.label} placement={placement} />
            </TabTrigger>
          ))}
        </Nav>
      </TabList>
    </Tabs>
  );
}

function TabBar({ children, style, ...props }: TabListProps) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      {...props}
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          backgroundColor: c.tabBar,
          borderTopColor: c.border,
          paddingBottom: Math.max(insets.bottom, space.sm),
        },
        style,
      ]}>
      <View style={styles.inner}>{children}</View>
    </View>
  );
}

function Sidebar({ children, style, ...props }: TabListProps) {
  const { c, e } = useTheme();
  const router = useRouter();
  const stats = useStats();
  return (
    // O TabList injeta `flexDirection: 'row'` em `style`; aqui ele vem primeiro para o menu ficar em coluna.
    <View {...props} accessibilityRole="tablist" style={[style, styles.sidebar, { backgroundColor: c.tabBar, borderRightColor: c.border }]}>
      <View style={styles.sideLogo}>
        <KivoLogo height={30} />
      </View>
      <View style={styles.sideNav}>{children}</View>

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
          <MascotHead size={40} face="happy" />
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
            Plano Free · ver planos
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
};

// `ref` fica de fora: o Slot do expo-router/ui encaminha a referência sozinho.
function TabButton({ icon: Icon, label, placement, isFocused, onPress, ref: _ref, ...props }: TabButtonProps) {
  const { c } = useTheme();
  const color = isFocused ? c.text : c.textSubtle;
  const side = placement === 'side';
  return (
    <Pressable
      {...props}
      onPress={(e) => {
        if (!isFocused) haptic.tap();
        onPress?.(e);
      }}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!isFocused }}
      style={(s) =>
        side
          ? [
              styles.sideTab,
              {
                backgroundColor: isFocused ? c.surfaceMuted : isHovered(s) || s.pressed ? c.bg : 'transparent',
              },
            ]
          : [styles.tab, s.pressed && { opacity: 0.7 }]
      }>
      {side ? (
        <>
          {/* "Você está aqui": um traço laranja da marca à esquerda do item ativo. */}
          {isFocused ? <View style={[styles.sideMark, { backgroundColor: c.accent }]} /> : null}
          <Icon size={size.icon} color={isFocused ? c.text : c.textMuted} strokeWidth={isFocused ? 2.3 : 1.9} />
        </>
      ) : (
        <View style={[styles.indicator, { backgroundColor: isFocused ? c.accentSoft : 'transparent' }]}>
          <Icon size={size.icon} color={isFocused ? c.text : color} strokeWidth={isFocused ? 2.4 : 2} />
        </View>
      )}
      <Text
        variant={side ? (isFocused ? 'bodyStrong' : 'body') : 'small'}
        color={side && !isFocused ? c.textMuted : color}
        numberOfLines={1}
        maxFontSizeMultiplier={side ? 1.4 : 1.2}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  slot: { flex: 1 },
  flex: { flex: 1 },
  bar: { borderTopWidth: StyleSheet.hairlineWidth, alignItems: 'center' },
  inner: { flexDirection: 'row', width: '100%', maxWidth: 640 },
  tab: {
    flex: 1,
    minHeight: size.tabBarHeight,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingTop: space.sm,
    paddingBottom: space.xs,
  },
  indicator: { width: 56, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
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
  sideTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: size.touch,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
  },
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
