import { useRouter } from 'expo-router';
import { Check, Lightbulb, RotateCcw, Sparkles, Trophy } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Tag } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { reviewConcepts } from '@/domain/mentor';
import { buildSession, type Grade } from '@/domain/flashcards';
import { terms } from '@/content/dictionary';
import { useFlashcards } from '@/store/flashcards';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const SESSION_SIZE = 12;

const grades: { grade: Grade; label: string; tone: 'danger' | 'warning' | 'success' }[] = [
  { grade: 'again', label: 'Errei', tone: 'danger' },
  { grade: 'good', label: 'Quase', tone: 'warning' },
  { grade: 'easy', label: 'Fácil', tone: 'success' },
];

const deckIds = terms.map((t) => t.id);
const termById = new Map(terms.map((t) => [t.id, t]));

/**
 * Flashcards com revisão espaçada: o baralho vem do dicionário e prioriza o que o aluno
 * errou. A nota ("Errei/Quase/Fácil") reagenda a carta (ver domain/flashcards.ts).
 */
export default function FlashcardsScreen() {
  const router = useRouter();
  const { c } = useTheme();
  const review = useFlashcards((s) => s.review);
  const conceptStats = useProgress((s) => s.concepts);

  // A rodada é fixada ao abrir a tela, para não reordenar a cada nota.
  const [session, setSession] = useState<string[]>(() =>
    buildSession(deckIds, useFlashcards.getState().states, new Date(), {
      size: SESSION_SIZE,
      priority: reviewConcepts(conceptStats, 8),
    }),
  );
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [tally, setTally] = useState({ again: 0, good: 0, easy: 0 });

  const toneColor: Record<'danger' | 'warning' | 'success', { bg: string; fg: string }> = {
    danger: { bg: c.dangerSoft, fg: c.danger },
    warning: { bg: c.warningSoft, fg: c.warning },
    success: { bg: c.successSoft, fg: c.success },
  };

  const restart = () => {
    setSession(
      buildSession(deckIds, useFlashcards.getState().states, new Date(), {
        size: SESSION_SIZE,
        priority: reviewConcepts(conceptStats, 8),
      }),
    );
    setIndex(0);
    setRevealed(false);
    setTally({ again: 0, good: 0, easy: 0 });
  };

  const onGrade = (grade: Grade) => {
    const id = session[index];
    review(id, grade);
    setTally((t) => ({ ...t, [grade]: t[grade] + 1 }));
    setRevealed(false);
    setIndex((i) => i + 1);
  };

  // Baralho vazio (sem termos) — não deveria acontecer, mas protege a tela.
  if (session.length === 0) {
    return (
      <Screen topBar={<TopBar title="Flashcards" />}>
        <MascotTip
          text="Tudo revisado por hoje! Suas cartas voltam quando chegar a hora de reforçar — assim você lembra na medida certa."
          face="joy"
          size={56}
        />
        <Button label="Voltar" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }

  const done = index >= session.length;

  if (done) {
    const total = tally.again + tally.good + tally.easy;
    return (
      <Screen topBar={<TopBar title="Flashcards" />} gap={space['2xl']}>
        <View style={styles.doneHead}>
          <View style={[styles.trophy, { backgroundColor: c.accentSoft }]}>
            <Trophy size={32} color={c.accent} />
          </View>
          <Text variant="title" align="center">
            Rodada concluída!
          </Text>
          <Text variant="callout" color="textMuted" align="center">
            Você revisou {total} {total === 1 ? 'carta' : 'cartas'}. As que você errou voltam logo; as fáceis, só mais pra frente.
          </Text>
        </View>
        <View style={styles.scoreRow}>
          <Score label="Fácil" n={tally.easy} bg={c.successSoft} fg={c.success} />
          <Score label="Quase" n={tally.good} bg={c.warningSoft} fg={c.warning} />
          <Score label="Errei" n={tally.again} bg={c.dangerSoft} fg={c.danger} />
        </View>
        <Button label="Revisar mais" icon={RotateCcw} onPress={restart} testID="flashcards-restart" />
        <Button label="Voltar" variant="quiet" onPress={() => router.back()} />
      </Screen>
    );
  }

  const term = termById.get(session[index])!;

  return (
    <Screen topBar={<TopBar title="Flashcards" />} gap={space.xl}>
      <View style={styles.progressRow}>
        <View style={styles.flex}>
          <ProgressBar value={index / session.length} label={`Carta ${index + 1} de ${session.length}`} color={c.accent} />
        </View>
        <Text variant="small" color="textMuted">
          {index + 1}/{session.length}
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={revealed ? term.name : `O que é ${term.name}? Toque para ver a resposta`}
        accessibilityHint={revealed ? undefined : 'Mostra a explicação'}
        onPress={() => setRevealed(true)}
        testID="flashcards-card"
        style={({ pressed }) => [styles.card, { backgroundColor: c.surface, borderColor: c.border }, pressed && !revealed && { backgroundColor: c.surfaceMuted }]}>
        <Tag label={term.category} bg={c.surfaceMuted} fg={c.textMuted} />
        <View style={styles.cardBody}>
          <Text variant="eyebrow" color="textMuted">
            {revealed ? 'Resposta' : 'Pergunta'}
          </Text>
          <Text variant="title" align="center">
            {term.name}
          </Text>
          {revealed ? (
            <>
              <Text variant="body" color="textMuted" align="center">
                {term.simple}
              </Text>
              <View style={[styles.example, { borderColor: c.border }]}>
                <Lightbulb size={16} color={c.accent} />
                <Text variant="caption" color="textMuted" style={styles.flex}>
                  {term.example}
                </Text>
              </View>
            </>
          ) : (
            <Text variant="caption" color="textSubtle" align="center">
              Tente lembrar o significado, depois toque para conferir.
            </Text>
          )}
        </View>
      </Pressable>

      {revealed ? (
        <View style={styles.grades}>
          <Text variant="caption" color="textMuted" align="center">
            Como foi lembrar?
          </Text>
          <View style={styles.gradeRow}>
            {grades.map((g) => (
              <Pressable
                key={g.grade}
                accessibilityRole="button"
                accessibilityLabel={g.label}
                onPress={() => onGrade(g.grade)}
                testID={`flashcards-grade-${g.grade}`}
                style={({ pressed }) => [styles.gradeBtn, { backgroundColor: toneColor[g.tone].bg }, pressed && { opacity: 0.7 }]}>
                <Text variant="bodyStrong" color={toneColor[g.tone].fg}>
                  {g.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : (
        <Button label="Mostrar resposta" icon={Check} onPress={() => setRevealed(true)} testID="flashcards-reveal" />
      )}

      <View style={styles.footNote}>
        <Sparkles size={15} color={c.textSubtle} />
        <Text variant="small" color="textMuted" style={styles.flex}>
          Revisão espaçada: o Kivo repete mais o que você erra e espaça o que você já domina.
        </Text>
      </View>
    </Screen>
  );
}

function Score({ label, n, bg, fg }: { label: string; n: number; bg: string; fg: string }) {
  return (
    <View style={[styles.score, { backgroundColor: bg }]}>
      <Text variant="stat" color={fg}>
        {n}
      </Text>
      <Text variant="small" color={fg}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  card: { minHeight: 260, borderWidth: 1, borderRadius: radius.xl, padding: space.xl, gap: space.md, justifyContent: 'flex-start' },
  cardBody: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md },
  example: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderWidth: 1, borderRadius: radius.md, padding: space.md, marginTop: space.xs },
  grades: { gap: space.sm },
  gradeRow: { flexDirection: 'row', gap: space.sm },
  gradeBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', height: 52, borderRadius: radius.lg },
  footNote: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.xs },
  doneHead: { alignItems: 'center', gap: space.md },
  trophy: { width: 64, height: 64, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  scoreRow: { flexDirection: 'row', gap: space.md },
  score: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: space.lg, borderRadius: radius.lg },
});
