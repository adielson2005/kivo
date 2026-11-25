import { ArrowDown, ArrowUp, Delete, Target } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { GameScreen, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { Text } from '@/components/ui/Text';
import { clueFor, type GuessLevel, middle, narrow } from '@/domain/games/guess';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'] as const;

/**
 * Adivinhe o Número: o app pensou num número e responde "maior" ou "menor" a cada chute.
 * A faixa que sobra aparece encolhendo: é a busca binária, sem o nome assustar. Teclado
 * próprio, para não depender do teclado do sistema.
 */
export default function GuessGame() {
  const run = useGameRun<GuessLevel>('guess', (l) => l.rounds.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<GuessLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const round = run.level.rounds[run.item];
  const [typed, setTyped] = useState('');
  const [range, setRange] = useState({ lo: round.min, hi: round.max });
  const [guesses, setGuesses] = useState<{ n: number; clue: 'higher' | 'lower' | 'right' }[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const found = guesses.some((g) => g.clue === 'right');
  const maxDigits = String(round.max).length;

  const press = (key: (typeof KEYS)[number]) => {
    if (found) return;
    haptic.tap();
    if (key === 'del') return setTyped((t) => t.slice(0, -1));
    if (key === 'ok') return shoot();
    setTyped((t) => (t.length >= maxDigits ? t : (t + key).replace(/^0+(?=\d)/, '')));
  };

  const shoot = () => {
    if (typed === '') return;
    const n = Number(typed);
    setTyped('');
    if (n < range.lo || n > range.hi) {
      // Fora da faixa que sobrou: avisa, sem contar como chute.
      setNote(spoken.guess.out(range.lo, range.hi));
      return;
    }
    const clue = clueFor(n, round.secret);
    const tries = guesses.length + 1;
    setGuesses((g) => [...g, { n, clue }]);
    if (clue === 'right') {
      haptic.success();
      setNote(null);
      // Primeira tentativa do desafio = achou dentro do limite da busca binária.
      run.answer(tries <= round.maxTries);
      run.solve(tries - round.maxTries);
      return;
    }
    const next = narrow(range, n, clue);
    setRange(next);
    setNote(`${clue === 'higher' ? spoken.guess.higher(n) : spoken.guess.lower(n)} ${spoken.guess.range(next.lo, next.hi)}`);
  };

  const span = round.max - round.min || 1;
  const left = ((range.lo - round.min) / span) * 100;
  const width = Math.max(2, ((range.hi - range.lo) / span) * 100);
  const footer = found ? (
    <SolvedPanel
      run={run}
      title={spoken.guess.right}
      body={`O número era ${round.secret}. Você chutou ${guesses.length} ${guesses.length === 1 ? 'vez' : 'vezes'} (dá para achar em até ${round.maxTries}). ${round.explanation}`}
    />
  ) : (
    <View style={styles.pad} accessibilityLabel="Teclado numérico">
      {KEYS.map((key) => (
        <Pressable
          key={key}
          testID={`guess-key-${key}`}
          accessibilityRole="button"
          accessibilityLabel={key === 'del' ? 'Apagar' : key === 'ok' ? 'Chutar' : key}
          onPress={() => press(key)}
          style={(s) => [
            styles.key,
            { backgroundColor: key === 'ok' ? c.accent : c.surface, borderColor: c.border },
            (s.pressed || isHovered(s)) && { opacity: 0.8 },
          ]}>
          {key === 'del' ? (
            <Delete size={22} color={c.text} />
          ) : key === 'ok' ? (
            <Text variant="bodyStrong" style={{ color: c.onAccent }}>
              Chutar
            </Text>
          ) : (
            <Text variant="subheading">{key}</Text>
          )}
        </Pressable>
      ))}
    </View>
  );

  return (
    <GameScreen
      run={run}
      tip={spoken.guess.tip}
      footer={footer}
      unit="Número"
      summary={{
        title: 'Você achou todos!',
        body: 'Chutar no meio e jogar fora metade a cada resposta é a busca binária. Com ela, 1.000 números se resolvem em 10 chutes.',
      }}>
      <View style={[styles.goal, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Target size={26} color={c.accent} />
        <Text variant="subheading" style={[styles.flex, read('subheading')]}>
          {spoken.guess.ask(round)}
        </Text>
        <ListenButton text={spoken.guess.ask(round)} />
      </View>

      <View style={styles.rangeBox}>
        <View style={[styles.rail, { backgroundColor: c.surfaceMuted }]}>
          <View style={[styles.window, { left: `${left}%` as const, width: `${width}%` as const, backgroundColor: c.successFill }]} />
        </View>
        <View style={styles.rangeText}>
          <Text variant="small" color="textMuted">
            {round.min}
          </Text>
          <Text variant="bodyStrong" testID="guess-range">
            entre {range.lo} e {range.hi}
          </Text>
          <Text variant="small" color="textMuted">
            {round.max}
          </Text>
        </View>
      </View>

      <View style={[styles.display, { borderColor: c.borderStrong }]}>
        <Text variant="display" testID="guess-typed" accessibilityLabel={typed ? `Seu chute: ${typed}` : 'Digite um número'}>
          {typed || (found ? String(round.secret) : '—')}
        </Text>
        {!found && guesses.length >= round.maxTries && range.hi > range.lo ? (
          <Text variant="small" color="textMuted">
            Dica: chute o meio da faixa, {middle(range)}
          </Text>
        ) : null}
      </View>

      {note ? (
        <Text variant="callout" style={read('callout')} testID="guess-note" accessibilityLiveRegion="polite">
          {note}
        </Text>
      ) : null}

      {guesses.length > 0 ? (
        <View style={styles.history}>
          {guesses.map((g, i) => {
            const Icon = g.clue === 'higher' ? ArrowUp : ArrowDown;
            return (
              <View key={i} style={[styles.chip, { backgroundColor: g.clue === 'right' ? c.successSoft : c.surfaceMuted }]}>
                <Text variant="bodyStrong">{g.n}</Text>
                {g.clue !== 'right' ? <Icon size={14} color={c.textMuted} /> : null}
              </View>
            );
          })}
        </View>
      ) : null}
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  goal: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.lg, borderWidth: 1 },
  rangeBox: { gap: space.xs },
  rail: { height: 12, borderRadius: 6, overflow: 'hidden' },
  window: { position: 'absolute', top: 0, bottom: 0, borderRadius: 6 },
  rangeText: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  display: { alignItems: 'center', gap: 2, paddingVertical: space.md, borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed' },
  history: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space.md, paddingVertical: space.xs, borderRadius: radius.full },
  pad: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, justifyContent: 'space-between' },
  key: { width: '32%', height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, borderWidth: 1 },
});
