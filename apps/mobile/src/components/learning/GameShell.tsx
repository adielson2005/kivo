import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, Play } from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { FeedbackPanel } from '@/components/learning/Feedback';
import { GameIntro, GameTopBar } from '@/components/learning/GameParts';
import { LevelPicker } from '@/components/learning/LevelPicker';
import { ResultView } from '@/components/learning/ResultView';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { gameById } from '@/content/games';
import { content } from '@/content/live';
import type { PlayableGame } from '@/content/schema';
import type { BaseLevel } from '@/domain/games/level';
import { spoken, withXp } from '@/domain/spoken';
import { useTeaching } from '@/hooks/useTeaching';
import { freshOrder, withShuffledOptions } from '@/lib/random';
import { rewards } from '@/services/rewards';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

type Phase = 'intro' | 'play' | 'summary';
const EMPTY: Record<string, unknown> = {};

/**
 * O andamento de uma partida dos jogos de lógica: fase, desafio atual, tentativas a mais, XP
 * e o resumo da sessão. Cada jogo só cuida do desafio em si.
 *
 * O desafio fica num componente com `key={run.roundKey}`: trocar de desafio ou de fase monta
 * um novo, com o estado zerado.
 *
 * Os desafios de cada fase vêm em ordem sorteada a cada partida (lib/random): `run.index` é o
 * desafio da vez no conteúdo da fase.
 */
export function useGameRun<L extends BaseLevel>(game: PlayableGame, countOf: (level: L) => number) {
  // As fases de quando a tela abriu: o catálogo pode mudar, a partida não.
  const [levels] = useState(() => content().levels[game] as unknown as L[]);
  const { level: levelParam } = useLocalSearchParams<{ level?: string }>();
  const router = useRouter();
  const completed = useProgress((s) => s.gameLevels[game] ?? EMPTY);
  const [levelIndex, setLevelIndex] = useState(() => Math.max(0, levels.findIndex((l) => l.id === levelParam)));
  const [phase, setPhase] = useState<Phase>('intro');
  const [item, setItem] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [gained, setGained] = useState(0);
  const [session, setSession] = useState({ xp: 0, levels: 0, mistakes: 0 });
  const orderFor = (i: number) => freshOrder(`${game}:${levels[i].id}`, countOf(levels[i]));
  const [order, setOrder] = useState(() => orderFor(levelIndex));

  const level = levels[levelIndex];
  const count = countOf(level);
  const lastItem = item === count - 1;
  const lastLevel = levelIndex === levels.length - 1;

  const startLevel = (i: number) => {
    setLevelIndex(i);
    setOrder(orderFor(i));
    setItem(0);
    setMistakes(0);
    setGained(0);
    setPhase('intro');
  };

  return {
    game,
    levels,
    level,
    levelIndex,
    completed,
    phase,
    item,
    /** O desafio da vez, na lista da fase (a ordem é sorteada). */
    index: order[item] ?? item,
    count,
    lastItem,
    gained,
    session,
    /** Muda a cada desafio: use como `key` do componente do desafio. */
    roundKey: `${level.id}-${item}`,
    startLevel,
    play: () => setPhase('play'),
    exit: () => (router.canGoBack() ? router.back() : router.replace('/')),
    toAllGames: () => router.replace('/games'),
    /** Primeira tentativa de cada desafio: alimenta a revisão do conceito. */
    answer: (right: boolean) => rewards.answer(level.conceptId, right),
    miss: (n = 1) => setMistakes((m) => m + n),
    /** Desafio resolvido. `extra`: tentativas a mais medidas no fim (ex.: movimentos além do mínimo). */
    solve: (extra = 0) => {
      const total = mistakes + Math.max(0, extra);
      if (extra > 0) setMistakes(total);
      if (!lastItem) return;
      const got = rewards.gameLevelCompleted(game, level.id, { base: level.xp, mistakes: total });
      setGained(got);
      setSession((s) => ({ xp: s.xp + got, levels: s.levels + 1, mistakes: s.mistakes + total }));
    },
    next: () => {
      if (!lastItem) setItem((i) => i + 1);
      else if (lastLevel) setPhase('summary');
      else startLevel(levelIndex + 1);
    },
    nextLabel: !lastItem ? 'Próximo desafio' : lastLevel ? 'Ver resultado' : 'Próxima fase',
  };
}

/** As alternativas do desafio em ordem sorteada, a mesma enquanto o desafio estiver na tela. */
export function useShuffledOptions<T extends { options: readonly unknown[] }>(item: T): T {
  const [shuffled] = useState(() => withShuffledOptions(item));
  return shuffled;
}

export type GameRun<L extends BaseLevel = BaseLevel> = ReturnType<typeof useGameRun<L>>;

type ScreenProps = {
  run: GameRun<BaseLevel>;
  /** Como jogar, dito pelo mascote na abertura. */
  tip: string;
  /** Resumo ao terminar a última fase. */
  summary: { title: string; body: string };
  /** O que vai no rodapé durante o desafio (botão de conferir, retorno). */
  footer?: ReactNode;
  /** Nome de cada desafio na barra de progresso ("Desafio 1 de 3"). */
  unit?: string;
  children: ReactNode;
};

/** A tela de um jogo de lógica: abertura, seletor de fases, desafio e resumo. */
export function GameScreen({ run, tip, summary, footer, unit = 'Desafio', children }: ScreenProps) {
  const { c } = useTheme();
  const info = gameById(run.game);
  const topBar = <GameTopBar title={info.title} onClose={run.exit} />;

  if (run.phase === 'summary') {
    return (
      <Screen
        topBar={topBar}
        footer={
          <>
            <Button label="Ver todos os jogos" icon={ArrowRight} onPress={run.toAllGames} />
            <Button label="Voltar" variant="outline" onPress={run.exit} />
          </>
        }>
        <ResultView
          passed
          eyebrow={info.title}
          title={summary.title}
          body={summary.body}
          xp={run.session.xp}
          stats={[
            { label: 'fases nesta sessão', value: String(run.session.levels) },
            { label: 'tentativas a mais', value: String(run.session.mistakes) },
          ]}
        />
      </Screen>
    );
  }

  const intro = run.phase === 'intro';
  return (
    <Screen
      topBar={topBar}
      footer={intro ? <Button label="Jogar" leadingIcon={Play} onPress={run.play} testID="game-start" /> : footer}>
      <LevelPicker levels={run.levels} current={run.levelIndex} completed={run.completed} onSelect={run.startLevel} />
      {intro ? (
        <GameIntro
          game={run.game}
          category={info.category}
          concept={run.level.concept}
          title={run.level.title}
          story={run.level.story}
          tip={tip}
        />
      ) : (
        <Animated.View key={`play-${run.roundKey}`} entering={FadeInDown.duration(220)} style={styles.play}>
          {run.count > 1 ? (
            <View style={styles.progress}>
              <View style={styles.flex}>
                <ProgressBar value={run.item / run.count} height={6} color={c.successFill} label="Desafios resolvidos" />
              </View>
              <Text variant="small" color="textMuted">
                {unit} {run.item + 1} de {run.count}
              </Text>
            </View>
          ) : null}
          {children}
        </Animated.View>
      )}
    </Screen>
  );
}

/** Retorno de desafio resolvido: no último da fase, com o XP e o fecho da fase. */
export function SolvedPanel({ run, title, body }: { run: GameRun<BaseLevel>; title: string; body: string }) {
  return (
    <FeedbackPanel
      testID="game-feedback"
      status="correct"
      title={run.lastItem ? withXp(title, run.gained) : title}
      body={run.lastItem ? `${body} ${run.level.success}`.trim() : body}
      actionLabel={run.nextLabel}
      onAction={run.next}
    />
  );
}

/** Retorno de erro: a dica a partir do segundo erro no mesmo desafio (crianças: já no primeiro). */
export function MissPanel({
  tries,
  title,
  body,
  hint,
  onRetry,
}: {
  tries: number;
  title: string;
  body: string;
  hint: string;
  onRetry: () => void;
}) {
  const { hintAfter } = useTeaching();
  const showHint = tries >= hintAfter && hint.trim() !== '';
  return (
    <FeedbackPanel
      testID="game-feedback"
      status={showHint ? 'hint' : 'incorrect'}
      title={showHint ? spoken.hint : title}
      body={showHint ? hint : body}
      actionLabel="Tentar de novo"
      onAction={onRetry}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  play: { gap: space.lg },
  progress: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
