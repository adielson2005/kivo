import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';

import { DotBuddy } from '@/components/art/Scenes';
import { SymbolPaths } from '@/components/brand/Logo';
import { Text } from '@/components/ui/Text';
import { useProfile } from '@/store/profile';
import { useTheme } from '@/theme/ThemeProvider';
import { palette, radius, space } from '@/theme/tokens';
import Svg from 'react-native-svg';

type Props = {
  passed: boolean;
  eyebrow: string;
  title: string;
  body: string;
  xp: number;
  stats: { label: string; value: string }[];
  children?: ReactNode;
};

/** Tela de resultado: o que foi demonstrado, XP ganho e o que revisar. */
export function ResultView({ passed, eyebrow, title, body, xp, stats, children }: Props) {
  const { c } = useTheme();
  const kids = useProfile((s) => s.ageGroup === 'kids');
  return (
    <View style={styles.root} testID="result-view" accessibilityLiveRegion="polite">
      <Animated.View entering={ZoomIn.duration(320)} style={[styles.emblem, { backgroundColor: passed ? c.hero : c.surfaceMuted }]}>
        {kids ? (
          <DotBuddy size={72} mood={passed ? 'happy' : 'thinking'} />
        ) : (
          <Svg width={64} height={81} viewBox="17 9 65 82">
            <SymbolPaths ink={passed ? palette.ivory100 : c.textSubtle} dot={palette.orange500} />
          </Svg>
        )}
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(120).duration(260)} style={styles.copy}>
        <Text variant="eyebrow" color="textMuted" align="center">
          {eyebrow}
        </Text>
        <Text variant="display" align="center" accessibilityRole="header">
          {title}
        </Text>
        <Text variant="body" color="textMuted" align="center">
          {body}
        </Text>
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(220).duration(260)} style={[styles.stats, { borderColor: c.border, backgroundColor: c.surface }]}>
        <View style={styles.stat}>
          <Text variant="stat" color={xp > 0 ? 'accent' : 'textMuted'}>
            +{xp}
          </Text>
          <Text variant="small" color="textMuted">
            XP
          </Text>
        </View>
        {stats.map((s) => (
          <View key={s.label} style={[styles.stat, { borderLeftColor: c.border, borderLeftWidth: StyleSheet.hairlineWidth }]}>
            <Text variant="stat">{s.value}</Text>
            <Text variant="small" color="textMuted" align="center">
              {s.label}
            </Text>
          </View>
        ))}
      </Animated.View>
      {children ? <Animated.View entering={FadeInDown.delay(300).duration(260)} style={styles.children}>{children}</Animated.View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'stretch', gap: space.xl, paddingTop: space.xl },
  emblem: { alignSelf: 'center', width: 120, height: 120, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center' },
  copy: { gap: space.sm },
  stats: { flexDirection: 'row', borderWidth: 1, borderRadius: radius.lg, paddingVertical: space.lg },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  children: { gap: space.md },
});
