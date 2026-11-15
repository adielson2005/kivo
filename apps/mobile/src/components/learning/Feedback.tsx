import { ArrowRight, Check, Lightbulb, RotateCcw } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ListenButton } from '@/components/learning/ListenButton';
import { spoken } from '@/domain/spoken';
import { RichText } from '@/components/learning/RichText';
import { MascotHead } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export type FeedbackStatus = 'correct' | 'incorrect' | 'hint';

type Props = {
  status: FeedbackStatus;
  title: string;
  body: string;
  actionLabel: string;
  onAction: () => void;
  secondary?: { label: string; onPress: () => void };
  testID?: string;
};

/**
 * Retorno imediato após uma resposta: explica o porquê, sem constranger.
 * Estado comunicado por ícone + título + cor (nunca só pela cor).
 */
export function FeedbackPanel({ status, title, body, actionLabel, onAction, secondary, testID }: Props) {
  const { c } = useTheme();
  const tone = {
    correct: { bg: c.successSoft, fg: c.success, Icon: Check },
    incorrect: { bg: c.dangerSoft, fg: c.danger, Icon: RotateCcw },
    hint: { bg: c.warningSoft, fg: c.warning, Icon: Lightbulb },
  }[status];

  return (
    <Animated.View
      entering={FadeInDown.duration(220)}
      testID={testID}
      accessibilityLiveRegion="polite"
      style={[styles.panel, { backgroundColor: tone.bg }]}>
      <View style={styles.head}>
        {/* O mascote reage; o selo garante que o estado não dependa só da expressão ou da cor. */}
        <View>
          <MascotHead size={46} face={status === 'correct' ? 'joy' : status === 'hint' ? 'think' : 'curious'} />
          <View style={[styles.icon, { backgroundColor: tone.fg, borderColor: tone.bg }]}>
            <tone.Icon size={12} color={c.surface} strokeWidth={3.2} />
          </View>
        </View>
        <Text variant="heading" color={tone.fg} style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        <ListenButton text={spoken.feedback(title, body)} testID={testID ? `${testID}-listen` : undefined} />
      </View>
      <RichText variant="callout" source={body} />
      <View style={styles.actions}>
        <Button label={actionLabel} onPress={onAction} icon={ArrowRight} testID={testID ? `${testID}-action` : undefined} />
        {secondary ? <Button label={secondary.label} onPress={secondary.onPress} variant="quiet" compact /> : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: { borderRadius: radius.lg, padding: space.lg, gap: space.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  icon: {
    position: 'absolute',
    right: -4,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1 },
  actions: { gap: space.xs, marginTop: space.xs },
});
