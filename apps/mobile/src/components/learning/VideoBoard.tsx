import { ArrowDown } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import type { Board } from '@/content/videoLessons';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { CodeBlock } from './CodeBlock';

/** O quadro da videoaula: o que a cena mostra enquanto o mascote fala. */
export function VideoBoard({ board }: { board: Board }) {
  const { c } = useTheme();
  switch (board.kind) {
    case 'title':
      return (
        <View style={styles.center}>
          <Text variant="display" color={c.onHero} align="center">
            {board.title}
          </Text>
          {board.subtitle ? (
            <Text variant="callout" color={c.onHeroMuted} align="center">
              {board.subtitle}
            </Text>
          ) : null}
        </View>
      );
    case 'fact':
      return (
        <View style={styles.center}>
          <Text variant="display" color={c.accent} align="center">
            {board.value}
          </Text>
          <Text variant="callout" color={c.onHero} align="center">
            {board.label}
          </Text>
        </View>
      );
    case 'points':
      return (
        <View style={styles.points}>
          {board.title ? (
            <Text variant="heading" color={c.onHero}>
              {board.title}
            </Text>
          ) : null}
          {board.items.map((item) => (
            <View key={item} style={styles.point}>
              <View style={[styles.dot, { backgroundColor: c.accent }]} />
              <Text variant="body" color={c.onHero} style={styles.flex}>
                {item}
              </Text>
            </View>
          ))}
        </View>
      );
    case 'code':
      return (
        <CodeBlock
          lines={board.lines}
          lang={board.lang}
          caption={board.caption}
          lineStates={Object.fromEntries((board.focus ?? []).map((i) => [i, 'selected' as const]))}
        />
      );
    case 'flow':
      // As etapas aparecem uma depois da outra, como o professor desenhando no quadro.
      return (
        <View style={styles.points} testID="video-flow">
          {board.title ? (
            <Text variant="heading" color={c.onHero}>
              {board.title}
            </Text>
          ) : null}
          {board.steps.map((step, i) => (
            <Animated.View key={step} entering={FadeInDown.delay(i * 380).duration(260)} style={styles.flowStep}>
              {i > 0 ? <ArrowDown size={16} color={c.accent} /> : null}
              <View style={[styles.flowBox, { borderColor: c.accent }]}>
                <Text variant="callout" color={c.onHero} align="center">
                  {step}
                </Text>
              </View>
            </Animated.View>
          ))}
        </View>
      );
    case 'compare':
      return (
        <View style={styles.compare} testID="video-compare">
          {[board.left, board.right].map((side, i) => (
            <Animated.View key={side.title} entering={FadeInDown.delay(i * 420).duration(260)} style={[styles.side, { borderColor: i === 0 ? c.onHeroMuted : c.accent }]}>
              <Text variant="subheading" color={i === 0 ? c.onHero : c.accent}>
                {side.title}
              </Text>
              {side.items.map((item) => (
                <Text key={item} variant="callout" color={c.onHero}>
                  {item}
                </Text>
              ))}
            </Animated.View>
          ))}
        </View>
      );
  }
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.sm, paddingVertical: space.lg },
  points: { gap: space.md, paddingVertical: space.sm },
  point: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  dot: { width: 8, height: 8, borderRadius: radius.full },
  flowStep: { alignItems: 'center', gap: 4 },
  flowBox: { borderWidth: 1.5, borderRadius: radius.md, paddingVertical: space.sm, paddingHorizontal: space.md, alignSelf: 'stretch' },
  compare: { flexDirection: 'row', gap: space.md },
  side: { flex: 1, borderWidth: 1.5, borderRadius: radius.md, padding: space.md, gap: space.xs },
});
