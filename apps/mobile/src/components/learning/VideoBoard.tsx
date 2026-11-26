import { StyleSheet, View } from 'react-native';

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
      return <CodeBlock lines={board.lines} lang={board.lang} caption={board.caption} />;
  }
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.sm, paddingVertical: space.lg },
  points: { gap: space.md, paddingVertical: space.sm },
  point: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  dot: { width: 8, height: 8, borderRadius: radius.full },
});
