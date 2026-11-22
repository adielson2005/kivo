import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Mascot } from '@/components/mascot/Mascot';
import { MASCOT_RATIO } from '@/components/mascot/mascotSvg';
import { Text } from '@/components/ui/Text';
import type { LoginMood } from '@/domain/loginMascot';
import { useGlass } from '@/theme/glass';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Props = {
  mood: LoginMood;
  /** Altura do mascote. */
  mascotSize: number;
  /** Balão com texto menor (teclado aberto, telas pequenas). */
  compact?: boolean;
};

/**
 * O mascote da tela de entrada e o que ele diz. Ele acompanha o formulário — acena,
 * anota o e-mail, tampa os olhos na senha, ajuda no erro e comemora — sem cenário:
 * a personagem é a marca, o resto da tela fica limpo.
 */
export function LoginStage({ mood, mascotSize, compact = false }: Props) {
  const { c } = useTheme();
  const glassy = useGlass();
  const m = mascotSize;
  return (
    <View style={styles.row}>
      <View style={{ width: m * MASCOT_RATIO.full, height: m }}>
        <Animated.View key={mood.pose} entering={FadeIn.duration(200)}>
          <Mascot pose={mood.pose} face={mood.face} peek={mood.peek} size={m} label={`Mascote da Kivo Lab: ${mood.line}`} />
        </Animated.View>
      </View>
      <View style={styles.bubbleSlot}>
        <Animated.View
          key={mood.line}
          entering={FadeIn.duration(200)}
          style={[styles.bubble, { backgroundColor: c.surface, borderColor: c.border }, glassy ? [glassy.clear, styles.clearBubble] : null]}
          accessibilityLiveRegion="polite"
          testID="login-mascot-line">
          <View style={[styles.tail, { backgroundColor: glassy ? '#F9FAFB' : c.surface, borderColor: glassy ? glassy.clear.borderColor : c.border }]} />
          <Text variant={compact ? 'caption' : 'callout'}>{mood.line}</Text>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  bubbleSlot: { flex: 1, minWidth: 0 },
  bubble: {
    alignSelf: 'flex-start',
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  clearBubble: { backgroundColor: 'rgba(248, 249, 251, 0.9)' },
  tail: {
    position: 'absolute',
    left: -6,
    top: '50%',
    marginTop: -6,
    width: 11,
    height: 11,
    borderLeftWidth: 1,
    borderBottomWidth: 1,
    transform: [{ rotate: '45deg' }],
  },
});
