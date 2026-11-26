import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { Text } from '@/components/ui/Text';
import { bestCommands, childrenOf, filesIn, nameOf, parentOf, prompt, type TerminalLevel } from '@/domain/games/terminal';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, typography } from '@/theme/tokens';

/**
 * Caça ao Arquivo: um terminal de verdade, só que com botões. ls mostra o conteúdo da pasta,
 * cd entra (cd .. volta) e cat abre o arquivo. Os arquivos só aparecem para abrir depois de um
 * ls — como na vida real, primeiro você olha. Passos além do caminho mais curto contam como erro.
 */
export default function TerminalGame() {
  const run = useGameRun<TerminalLevel>('terminal', (l) => l.tasks.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<TerminalLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const task = run.level.tasks[run.index];
  const [at, setAt] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [listed, setListed] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [missed, setMissed] = useState(false);
  const [tries, setTries] = useState(0);
  const [solved, setSolved] = useState(false);

  const say = (...lines: string[]) => setHistory((h) => [...h, ...lines].slice(-14));

  const ls = () => {
    haptic.tap();
    const folders = childrenOf(task, at).map((f) => `${nameOf(f)}/`);
    const files = filesIn(task, at).map((f) => f.name);
    say(`${prompt(at)} ls`, [...folders, ...files].join('   ') || '(pasta vazia)');
    setListed((l) => (l.includes(at) ? l : [...l, at]));
  };

  const cd = (to: string, label: string) => {
    haptic.tap();
    say(`${prompt(at)} cd ${label}`);
    setAt(to);
    setMoves((m) => m + 1);
  };

  const cat = (name: string) => {
    say(`${prompt(at)} cat ${name}`);
    if (name !== task.target) {
      if (tries === 0) run.answer(false);
      haptic.error();
      setTries((t) => t + 1);
      setMissed(true);
      run.miss();
      return;
    }
    if (tries === 0) run.answer(true);
    haptic.success();
    say(`(abrindo ${name}…)`);
    setSolved(true);
    run.solve(moves + 1 - bestCommands(task));
  };

  const commands: { label: string; run: () => void; id: string }[] = [
    { label: 'ls', run: ls, id: 'ls' },
    ...(at !== '' ? [{ label: 'cd ..', run: () => cd(parentOf(at), '..'), id: 'cd-up' }] : []),
    ...childrenOf(task, at).map((f) => ({ label: `cd ${nameOf(f)}`, run: () => cd(f, nameOf(f)), id: `cd-${nameOf(f)}` })),
    ...(listed.includes(at) ? filesIn(task, at).map((f) => ({ label: `cat ${f.name}`, run: () => cat(f.name), id: `cat-${f.name}` })) : []),
  ];

  const footer = solved ? (
    <SolvedPanel run={run} title={spoken.terminal.right} body={task.explanation} />
  ) : missed ? (
    <MissPanel tries={tries} title={spoken.terminal.wrong} body={spoken.terminal.wrongBody} hint={task.hint} onRetry={() => setMissed(false)} />
  ) : null;

  return (
    <GameScreen
      run={run}
      tip={spoken.terminal.tip}
      footer={footer}
      unit="Missão"
      summary={{
        title: 'Hacker do bem!',
        body: 'ls, cd, cd .. e cat. Com esses comandos você navega em qualquer computador ou servidor, mesmo sem tela e sem mouse.',
      }}>
      <View style={styles.ask}>
        <Text variant="subheading" style={[styles.flex, read('subheading')]} accessibilityRole="header" testID="terminal-ask">
          {task.ask}
        </Text>
        <ListenButton text={task.ask} />
      </View>
      <View style={[styles.console, { backgroundColor: c.codeBg }]} testID="terminal-console" accessibilityLiveRegion="polite">
        {history.map((line, i) => (
          <Text key={i} style={[typography.codeSmall, { color: line.startsWith('~') ? c.codeString : c.codeText }]}>
            {line}
          </Text>
        ))}
        <Text style={[typography.codeSmall, { color: c.codeString }]}>{prompt(at)} _</Text>
      </View>
      {solved || missed ? null : (
        <View style={styles.commands}>
          {commands.map((cmd) => (
            <Pressable
              key={cmd.id}
              testID={`terminal-${cmd.id}`}
              accessibilityRole="button"
              accessibilityLabel={`Comando ${cmd.label}`}
              onPress={cmd.run}
              style={({ pressed }) => [styles.command, { backgroundColor: pressed ? c.codeLineHighlight : c.codeBg }]}>
              <Text style={[typography.code, { color: c.codeText }]}>{cmd.label}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  ask: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  console: { borderRadius: radius.lg, padding: space.md, gap: 2, minHeight: 140 },
  commands: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  command: { borderRadius: radius.md, paddingVertical: space.sm, paddingHorizontal: space.md },
});
