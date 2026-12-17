import { ArrowRight, Check, Share2, Swords, User, X } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';

import { MascotHead, MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { type QuickChallenge, quickChallenges } from '@/content/quickChallenges';
import { botChoice, DUEL_QUESTIONS, type DuelMode, duelHeadline, duelShareText, KIVO_SKILL } from '@/domain/duel';
import { sample, withShuffledOptions } from '@/lib/random';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Phase = 'p1' | 'handoff' | 'p2' | 'answer' | 'reveal' | 'done';

function draw(): QuickChallenge[] {
  return sample('duel', quickChallenges, DUEL_QUESTIONS).map((q) => withShuffledOptions(q));
}

export default function DuelScreen() {
  const { c } = useTheme();
  const rand = useRef(Math.random).current;

  const [mode, setMode] = useState<DuelMode | null>(null);
  const [questions, setQuestions] = useState<QuickChallenge[]>([]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('p1');
  const [scores, setScores] = useState({ you: 0, rival: 0 });
  const [pick1, setPick1] = useState<string | null>(null);
  const [pick2, setPick2] = useState<string | null>(null);

  const start = (m: DuelMode) => {
    setMode(m);
    setQuestions(draw());
    setIndex(0);
    setScores({ you: 0, rival: 0 });
    setPick1(null);
    setPick2(null);
    setPhase(m === 'friend' ? 'p1' : 'answer');
  };

  const q = questions[index];

  const advance = () => {
    if (index + 1 >= DUEL_QUESTIONS) {
      setPhase('done');
    } else {
      setIndex((i) => i + 1);
      setPick1(null);
      setPick2(null);
      setPhase(mode === 'friend' ? 'p1' : 'answer');
    }
  };

  // Modo amigo: Jogador 1 responde, passa o celular, Jogador 2 responde, revela.
  const onP1 = (id: string) => {
    setPick1(id);
    setPhase('handoff');
  };
  const onP2 = (id: string) => {
    setPick2(id);
    setScores((s) => ({
      you: s.you + (pick1 === q.correct ? 1 : 0),
      rival: s.rival + (id === q.correct ? 1 : 0),
    }));
    setPhase('reveal');
  };
  // Modo Kivo: você responde, o robô escolhe, revela.
  const onYou = (id: string) => {
    const bot = botChoice(q, KIVO_SKILL, rand);
    setPick1(id);
    setPick2(bot);
    setScores((s) => ({
      you: s.you + (id === q.correct ? 1 : 0),
      rival: s.rival + (bot === q.correct ? 1 : 0),
    }));
    setPhase('reveal');
  };

  const shareResult = async () => {
    try {
      await Share.share({ message: duelShareText(scores.you, scores.rival) });
    } catch {
      // Cancelado.
    }
  };

  // ----- Escolha do modo -----
  if (!mode) {
    return (
      <Screen topBar={<TopBar title="Duelo relâmpago" />} gap={space['2xl']}>
        <MascotTip text="Que tal um duelo? 5 perguntas rápidas de tecnologia. Escolha seu adversário!" face="joy" size={56} />
        <Section title="Contra quem?">
          <View style={styles.modes}>
            <ModeCard
              icon={<User size={22} color={c.accent} />}
              title="Um amigo"
              detail="No mesmo aparelho, cada um responde na sua vez"
              onPress={() => start('friend')}
              testID="duel-mode-friend"
            />
            <ModeCard
              icon={<MascotHead size={30} face="wink" />}
              title="O Kivo"
              detail="Enfrente o robô — ele é bom, mas erra de vez em quando"
              onPress={() => start('kivo')}
              testID="duel-mode-kivo"
            />
          </View>
        </Section>
      </Screen>
    );
  }

  const youLabel = mode === 'kivo' ? 'Você' : 'Jogador 1';
  const rivalLabel = mode === 'kivo' ? 'Kivo' : 'Jogador 2';

  const scoreboard = (
    <View style={styles.scoreboard}>
      <ScorePill label={youLabel} n={scores.you} bg={c.accentSoft} fg={c.accent} />
      <Text variant="caption" color="textMuted">
        {index + (phase === 'done' ? 0 : 1)}
        {phase === 'done' ? '' : `/${DUEL_QUESTIONS}`}
      </Text>
      <ScorePill label={rivalLabel} n={scores.rival} bg={c.surfaceMuted} fg={c.text} />
    </View>
  );

  // ----- Placar final -----
  if (phase === 'done') {
    return (
      <Screen topBar={<TopBar title="Duelo relâmpago" />} gap={space['2xl']}>
        {scoreboard}
        <View style={styles.doneHead}>
          <MascotHead size={72} face={scores.you >= scores.rival ? 'joy' : 'curious'} />
          <Text variant="title" align="center">
            {duelHeadline(mode, scores.you, scores.rival)}
          </Text>
          <Text variant="callout" color="textMuted" align="center">
            {youLabel} {scores.you} × {scores.rival} {rivalLabel}
          </Text>
        </View>
        <Button label="Jogar de novo" icon={Swords} onPress={() => start(mode)} testID="duel-rematch" />
        {mode === 'kivo' ? <Button label="Compartilhar resultado" variant="outline" icon={Share2} onPress={shareResult} /> : null}
        <Button label="Trocar de adversário" variant="quiet" onPress={() => setMode(null)} />
      </Screen>
    );
  }

  // ----- Passar o celular (modo amigo) -----
  if (phase === 'handoff') {
    return (
      <Screen topBar={<TopBar title="Duelo relâmpago" />} gap={space['2xl']}>
        {scoreboard}
        <View style={styles.handoff}>
          <MascotHead size={64} face="wink" />
          <Text variant="title" align="center">
            Passe o celular para o Jogador 2
          </Text>
          <Text variant="callout" color="textMuted" align="center">
            Sem espiar a resposta do Jogador 1! 😄
          </Text>
        </View>
        <Button label="Estou pronto" icon={ArrowRight} onPress={() => setPhase('p2')} testID="duel-handoff" />
      </Screen>
    );
  }

  const answering = phase === 'p1' || phase === 'p2' || phase === 'answer';
  const turnLabel = phase === 'p2' ? 'Vez do Jogador 2' : mode === 'friend' ? 'Vez do Jogador 1' : 'Sua vez';

  return (
    <Screen topBar={<TopBar title="Duelo relâmpago" />} gap={space.xl}>
      {scoreboard}
      <Text variant="eyebrow" color="accent">
        {turnLabel}
      </Text>
      <Text variant="heading">{q.question}</Text>

      <View style={styles.options}>
        {q.options.map((o) => {
          const isCorrect = o.id === q.correct;
          const youChose = pick1 === o.id;
          const rivalChose = pick2 === o.id;
          let bg = c.surface;
          let border = c.border;
          if (phase === 'reveal') {
            if (isCorrect) {
              bg = c.successSoft;
              border = c.successFill;
            } else if (youChose || rivalChose) {
              bg = c.dangerSoft;
              border = c.danger;
            }
          }
          return (
            <Pressable
              key={o.id}
              disabled={!answering}
              accessibilityRole="button"
              accessibilityLabel={o.text}
              onPress={() => (phase === 'answer' ? onYou(o.id) : phase === 'p1' ? onP1(o.id) : onP2(o.id))}
              testID={`duel-option-${o.id}`}
              style={({ pressed }) => [styles.option, { backgroundColor: bg, borderColor: border }, pressed && answering && { opacity: 0.8 }]}>
              <Text variant="body" style={styles.flex}>
                {o.text}
              </Text>
              {phase === 'reveal' ? (
                <View style={styles.marks}>
                  {youChose ? <Mark label={youLabel} ok={isCorrect} c={c} /> : null}
                  {rivalChose ? <Mark label={rivalLabel} ok={isCorrect} c={c} /> : null}
                  {isCorrect && !youChose && !rivalChose ? <Check size={18} color={c.success} strokeWidth={3} /> : null}
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {phase === 'reveal' ? (
        <>
          <View style={[styles.explain, { backgroundColor: c.surfaceMuted }]}>
            <Text variant="caption" color="textMuted">
              {q.explanation}
            </Text>
          </View>
          <Button
            label={index + 1 >= DUEL_QUESTIONS ? 'Ver o placar' : 'Próxima'}
            icon={ArrowRight}
            onPress={advance}
            testID="duel-next"
          />
        </>
      ) : null}
    </Screen>
  );
}

function ModeCard({ icon, title, detail, onPress, testID }: { icon: React.ReactNode; title: string; detail: string; onPress: () => void; testID?: string }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [styles.modeCard, { backgroundColor: c.surface, borderColor: c.border }, pressed && { backgroundColor: c.surfaceMuted }]}>
      <View style={[styles.modeIcon, { backgroundColor: c.accentSoft }]}>{icon}</View>
      <View style={styles.flex}>
        <Text variant="bodyStrong">{title}</Text>
        <Text variant="caption" color="textMuted">
          {detail}
        </Text>
      </View>
    </Pressable>
  );
}

function ScorePill({ label, n, bg, fg }: { label: string; n: number; bg: string; fg: string }) {
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text variant="small" color={fg}>
        {label}
      </Text>
      <Text variant="bodyStrong" color={fg}>
        {n}
      </Text>
    </View>
  );
}

function Mark({ label, ok, c }: { label: string; ok: boolean; c: ReturnType<typeof useTheme>['c'] }) {
  return (
    <View style={styles.mark}>
      {ok ? <Check size={14} color={c.success} strokeWidth={3} /> : <X size={14} color={c.danger} strokeWidth={3} />}
      <Text variant="small" color={ok ? 'success' : 'danger'}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  modes: { gap: space.md },
  modeCard: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderWidth: 1, borderRadius: radius.lg },
  modeIcon: { width: 52, height: 52, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  scoreboard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm, paddingHorizontal: space.md, borderRadius: radius.full },
  options: { gap: space.sm },
  option: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.lg, borderWidth: 1, borderRadius: radius.lg, minHeight: 56 },
  marks: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  mark: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  explain: { padding: space.lg, borderRadius: radius.lg },
  doneHead: { alignItems: 'center', gap: space.md },
  handoff: { alignItems: 'center', gap: space.md, paddingVertical: space.xl },
});
