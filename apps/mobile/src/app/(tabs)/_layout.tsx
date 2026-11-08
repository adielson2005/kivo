import { TabList, type TabListProps, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { BookOpen, CircleUserRound, Compass, House, LibraryBig, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/Text';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { size, space } from '@/theme/tokens';

/**
 * Navegação principal (seção 8): Início, Aprender, Explorar, Biblioteca, Perfil.
 * A aba ativa é marcada pelo ponto laranja da marca — "você está aqui".
 */
export default function TabsLayout() {
  return (
    <Tabs>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        <TabBar>
          <TabTrigger name="index" href="/" asChild>
            <TabButton icon={House} label="Início" />
          </TabTrigger>
          <TabTrigger name="learn" href="/learn" asChild>
            <TabButton icon={BookOpen} label="Aprender" />
          </TabTrigger>
          <TabTrigger name="explore" href="/explore" asChild>
            <TabButton icon={Compass} label="Explorar" />
          </TabTrigger>
          <TabTrigger name="library" href="/library" asChild>
            <TabButton icon={LibraryBig} label="Biblioteca" />
          </TabTrigger>
          <TabTrigger name="profile" href="/profile" asChild>
            <TabButton icon={CircleUserRound} label="Perfil" />
          </TabTrigger>
        </TabBar>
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
        { backgroundColor: c.tabBar, borderTopColor: c.border, paddingBottom: Math.max(insets.bottom, space.sm) },
        style,
      ]}>
      <View style={styles.inner}>{children}</View>
    </View>
  );
}

type TabButtonProps = TabTriggerSlotProps & { icon: LucideIcon; label: string };

// `ref` fica de fora: o Slot do expo-router/ui encaminha a referência sozinho.
function TabButton({ icon: Icon, label, isFocused, onPress, ref: _ref, ...props }: TabButtonProps) {
  const { c } = useTheme();
  const color = isFocused ? c.text : c.textSubtle;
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
      style={({ pressed }) => [styles.tab, pressed && { opacity: 0.7 }]}>
      <View style={[styles.marker, { backgroundColor: isFocused ? c.accent : 'transparent' }]} />
      <Icon size={size.icon} color={color} strokeWidth={isFocused ? 2.4 : 2} />
      <Text variant="small" color={color} numberOfLines={1} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  slot: { flex: 1 },
  bar: { borderTopWidth: StyleSheet.hairlineWidth, alignItems: 'center' },
  inner: { flexDirection: 'row', width: '100%', maxWidth: 640 },
  tab: {
    flex: 1,
    minHeight: size.tabBarHeight,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingTop: space.xs,
  },
  marker: { width: 6, height: 6, borderRadius: 3, marginBottom: 2 },
});
