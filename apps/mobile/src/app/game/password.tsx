import { LockKeyhole } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, useShuffledOptions, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { OptionCard } from '@/components/ui/Choice';
import { Text } from '@/components/ui/Text';
import { type PasswordLevel, strength, STRENGTH_LABEL } from '@/domain/games/password';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, typography } from '@/theme/tokens';

/**
 * Cofre de Senhas: três senhas, qual é a mais forte? Depois de acertar, cada uma mostra o
 * medidor de força — tamanho e mistura contam, senha comum não vale nada.
 */
export default function PasswordGame() {
  const run = useGameRun<PasswordLevel>('password', (l) => l.rounds.length);
  return <Round key={run.roundKey} run={run} />;
}

function Meter({ password }: { password: string }) {
  const { c } = useTheme();
  const level = strength(password);
  const color = level <= 1 ? c.danger : level === 2 ? c.warning : c.success;
  return (
    <View style={styles.meter} accessibilityLabel={`Força: ${STRENGTH_LABEL[level]}`}>
      <View style={styles.bars}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.bar, { backgroundColor: i < Math.max(1, level) ? color : c.border }]} />
        ))}
      </View>
      <Text variant="caption" color={color}>
        {STRENGTH_LABEL[level]}
      </Text>
    </View>
  );
}

function Round({ run }: { run: GameRun<PasswordLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const item = useShuffledOptions(run.level.rounds[run.index]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [wrong, setWrong] = useState<string[]>([]);
  const solved = chosen === item.correct;

  const pick = (id: string) => {
    if (solved || wrong.includes(id)) return;
    const right = id === item.correct;
    if (wrong.length === 0) run.answer(right);
    setChosen(id);
    if (right) {
      haptic.success();
      run.solve();
    } else {
      haptic.error();
      setWrong((w) => [...w, id]);
      run.miss();
    }
  };

  const footer = solved ? (
    <SolvedPanel run={run} title={spoken.password.right} body={item.explanation} />
  ) : chosen !== null ? (
    <MissPanel tries={wrong.length} title={spoken.password.wrong} body={spoken.password.wrongBody} hint={item.hint} onRetry={() => setChosen(null)} />
  ) : null;

  return (
    <GameScreen
      run={run}
      tip={spoken.password.tip}
      footer={footer}
      unit="Cofre"
      summary={{
        title: 'Cofre trancado!',
        body: 'Senha longa, sem informação sua, uma para cada conta e verificação em duas etapas. Com isso, você já está à frente da maioria das pessoas.',
      }}>
      <View style={styles.ask}>
        <LockKeyhole size={22} color={c.accent} />
        <Text variant="subheading" style={[styles.flex, read('subheading')]} accessibilityRole="header" testID="password-ask">
          {item.ask}
        </Text>
        <ListenButton text={spoken.password.question(item)} />
      </View>
      <View style={styles.options}>
        {item.options.map((o) => (
          <View key={o.id} style={styles.option}>
            <OptionCard
              testID={`password-option-${o.id}`}
              title={o.text}
              selected={chosen === o.id}
              disabled={solved || wrong.includes(o.id)}
              textStyle={{ ...read('body'), ...typography.code }}
              result={solved && o.id === item.correct ? 'correct' : wrong.includes(o.id) ? 'wrong' : undefined}
              onPress={() => pick(o.id)}
            />
            {solved || wrong.includes(o.id) ? <Meter password={o.text} /> : null}
          </View>
        ))}
      </View>
      <View style={[styles.note, { backgroundColor: c.surfaceMuted, borderRadius: radius.md }]}>
        <Text variant="caption" color="textMuted">
          São só exemplos: nunca use uma senha que apareceu num jogo, num vídeo ou na internet.
        </Text>
      </View>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  ask: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  options: { gap: space.md },
  option: { gap: space.xs },
  meter: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.sm },
  bars: { flexDirection: 'row', gap: 4 },
  bar: { width: 28, height: 6, borderRadius: 3 },
  note: { padding: space.md },
});
