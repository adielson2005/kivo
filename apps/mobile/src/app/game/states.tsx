import { Flag } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { GameScreen, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { Text } from '@/components/ui/Text';
import { eventsOf, shortest, type StatesLevel, step } from '@/domain/games/states';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Máquina de Estados: um aparelho (porta, player, tela de app) num estado de cada vez. A pessoa
 * toca nos eventos até chegar ao estado pedido. Evento que não vale ali não faz nada; passos
 * além do caminho mais curto contam como erro.
 */
export default function StatesGame() {
  const run = useGameRun<StatesLevel>('states', (l) => l.machines.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<StatesLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const machine = run.level.machines[run.index];
  const [now, setNow] = useState(machine.start);
  const [steps, setSteps] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const solved = now === machine.goal;
  const label = (id: string) => machine.states.find((s) => s.id === id)?.label ?? id;

  const fire = (event: string) => {
    if (solved) return;
    const to = step(machine, now, event);
    const taken = steps + 1;
    setSteps(taken);
    if (!to) {
      haptic.error();
      setNote(spoken.states.nothing);
      return;
    }
    haptic.tap();
    setNote(`${event}: ${label(now)} → ${label(to)}`);
    setNow(to);
    if (to === machine.goal) {
      const extra = taken - (shortest(machine) ?? taken);
      run.answer(extra === 0);
      haptic.success();
      run.solve(extra);
    }
  };

  return (
    <GameScreen
      run={run}
      tip={spoken.states.tip}
      footer={solved ? <SolvedPanel run={run} title={spoken.states.right} body={machine.explanation} /> : null}
      unit="Máquina"
      summary={{
        title: 'Engenheiro de estados!',
        body: 'Pensar em estados e eventos organiza qualquer sistema: semáforo, porta automática, player de música e as telas de um app.',
      }}>
      <View style={styles.ask}>
        <Text variant="subheading" style={[styles.flex, read('subheading')]} accessibilityRole="header" testID="states-ask">
          {machine.ask}
        </Text>
        <ListenButton text={spoken.states.question(machine.ask, label(machine.start))} />
      </View>
      <View style={styles.states} testID="states-map">
        {machine.states.map((s) => {
          const here = s.id === now;
          const goal = s.id === machine.goal;
          return (
            <View
              key={s.id}
              testID={`state-${s.id}`}
              accessibilityLabel={`${s.label}${here ? ', estado atual' : ''}${goal ? ', estado pedido' : ''}`}
              style={[
                styles.state,
                { borderColor: here ? c.accent : goal ? c.success : c.border, backgroundColor: here ? c.accentSoft : c.surface },
              ]}>
              {goal ? <Flag size={14} color={c.success} /> : null}
              <Text variant="callout" color={here ? c.text : 'textMuted'}>
                {s.label}
              </Text>
            </View>
          );
        })}
      </View>
      {note ? (
        <Text variant="callout" color="textMuted" accessibilityLiveRegion="polite" testID="states-note">
          {note}
        </Text>
      ) : null}
      {solved ? null : (
        <View style={styles.events}>
          {eventsOf(machine).map((event) => (
            <Pressable
              key={event}
              testID={`event-${event}`}
              accessibilityRole="button"
              accessibilityLabel={`Evento: ${event}`}
              onPress={() => fire(event)}
              style={({ pressed }) => [styles.event, { backgroundColor: pressed ? c.primarySoft : c.surfaceMuted }]}>
              <Text variant="callout">{event}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <Text variant="caption" color="textMuted">
        Passos: {steps}
      </Text>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  ask: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  states: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  state: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 2, borderRadius: radius.full, paddingHorizontal: space.md, paddingVertical: space.sm },
  events: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  event: { borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: space.sm },
});
