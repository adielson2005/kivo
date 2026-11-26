import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { OptionCard } from '@/components/ui/Choice';
import { Text } from '@/components/ui/Text';
import { TYPE_LABEL, type TypesLevel, VALUE_TYPES, type ValueType } from '@/domain/games/types';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, typography } from '@/theme/tokens';

/**
 * Que Tipo É?: um valor de Python por vez; a pessoa toca no tipo dele. As pegadinhas são as
 * de sempre: número entre aspas é texto, e o resultado de uma conta também tem tipo.
 */
export default function TypesGame() {
  const run = useGameRun<TypesLevel>('types', (l) => l.rounds.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<TypesLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const round = run.level.rounds[run.index];
  const [at, setAt] = useState(0);
  const [chosen, setChosen] = useState<ValueType | null>(null);
  const [tries, setTries] = useState(0);
  const [firstTry, setFirstTry] = useState(true);
  const solved = at >= round.values.length;
  const value = round.values[Math.min(at, round.values.length - 1)];

  const pick = (type: ValueType) => {
    if (solved || chosen) return;
    if (type !== value.type) {
      if (firstTry) run.answer(false);
      setFirstTry(false);
      haptic.error();
      setChosen(type);
      setTries((t) => t + 1);
      run.miss();
      return;
    }
    haptic.tap();
    const next = at + 1;
    setAt(next);
    setTries(0);
    if (next >= round.values.length) {
      if (firstTry) run.answer(true);
      haptic.success();
      run.solve();
    }
  };

  const footer = solved ? (
    <SolvedPanel run={run} title={spoken.types.right} body={round.explanation} />
  ) : chosen ? (
    <MissPanel tries={tries} title={spoken.types.wrong} body={spoken.types.wrongBody} hint={round.hint} onRetry={() => setChosen(null)} />
  ) : null;

  return (
    <GameScreen
      run={run}
      tip={spoken.types.tip}
      footer={footer}
      unit="Rodada"
      summary={{
        title: 'Tipos no lugar!',
        body: 'Saber o tipo de cada valor evita os bugs mais comuns, como somar um número com um texto. Toda linguagem tem tipos; algumas conferem antes de rodar.',
      }}>
      <View style={styles.done}>
        {round.values.slice(0, at).map((v) => (
          <View key={v.text} style={[styles.doneChip, { backgroundColor: c.successSoft }]}>
            <Check size={12} color={c.success} />
            <Text variant="caption">
              {v.text} → {TYPE_LABEL[v.type]}
            </Text>
          </View>
        ))}
      </View>
      {solved ? null : (
        <Animated.View key={at} entering={FadeInDown.duration(220)} style={[styles.value, { backgroundColor: c.codeBg }]}>
          <Text style={[typography.code, styles.big, { color: c.codeText }]} testID="types-value">
            {value.text}
          </Text>
          <ListenButton text={spoken.types.question(value.text)} />
        </Animated.View>
      )}
      {solved ? null : (
        <View style={styles.options}>
          {VALUE_TYPES.map((type) => (
            <OptionCard
              key={type}
              testID={`types-${type}`}
              title={TYPE_LABEL[type]}
              selected={chosen === type}
              disabled={!!chosen}
              textStyle={read('body')}
              result={chosen === type ? 'wrong' : undefined}
              onPress={() => pick(type)}
            />
          ))}
        </View>
      )}
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  done: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  doneChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space.sm, paddingVertical: 4, borderRadius: radius.full },
  value: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.md, borderRadius: radius.lg, padding: space.xl },
  big: { fontSize: 24, lineHeight: 32 },
  options: { gap: space.sm },
});
