import { Feather } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInLeft } from 'react-native-reanimated';
import Svg, { Circle, Rect } from 'react-native-svg';

import { CodeBlock, type LineState } from '@/components/learning/CodeBlock';
import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { GiftBox, namedColor, NatalStage, useNatal } from '@/components/natal/kit';
import { Text } from '@/components/ui/Text';
import { type BeltLevel, beltLines, condText, giftText, route, SIZE_NAMES } from '@/domain/games/natal/esteira';
import { spoken } from '@/domain/spoken';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const SIZE_PX = { P: 48, M: 64, G: 82 } as const;

/**
 * Esteira de Presentes: um presente de cada vez chega pela esteira. A pessoa lê as regras e
 * toca na saída. Errou: o retorno mostra a regra que vale para aquele presente.
 */
export default function EsteiraGame() {
  const run = useGameRun<BeltLevel>('natal-esteira', (l) => l.belts.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<BeltLevel> }) {
  const { c } = useTheme();
  const n = useNatal();
  const belt = run.level.belts[run.index];
  const [at, setAt] = useState(0);
  const [miss, setMiss] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const [firstAnswered, setFirstAnswered] = useState(false);
  const done = at >= belt.gifts.length;
  const gift = belt.gifts[Math.min(at, belt.gifts.length - 1)];
  const lines = beltLines(belt);
  const t = spoken.natal.esteira;
  const label = (id: string) => belt.chutes.find((x) => x.id === id)?.label ?? id;

  const send = (to: string) => {
    if (done || miss) return;
    const right = route(belt, gift);
    if (!firstAnswered) {
      run.answer(right.to === to);
      setFirstAnswered(true);
    }
    if (right.to === to) {
      haptic.tap();
      const next = at + 1;
      setAt(next);
      setNote(`${t.sorted} ${label(to)}.`);
      if (next >= belt.gifts.length) {
        haptic.success();
        run.solve();
      }
    } else {
      haptic.error();
      const r = belt.rules[right.rule];
      setMiss(t.wrongBody(r.when ? condText(r.when) : 'senão', label(right.to)));
      setTries((x) => x + 1);
      run.miss();
    }
  };

  const ruleOf = done ? null : route(belt, gift).rule;
  const lineStates: Record<number, LineState> = miss && ruleOf !== null ? { [ruleOf * 2]: 'selected' } : {};

  const footer = done ? (
    <SolvedPanel run={run} title={t.right} body={belt.explanation} />
  ) : miss ? (
    <MissPanel tries={tries} title={t.wrong} body={miss} hint={belt.hint} onRetry={() => setMiss(null)} />
  ) : null;

  return (
    <GameScreen
      run={run}
      tip={t.tip}
      footer={footer}
      unit="Esteira"
      summary={{
        title: 'Chefe da esteira!',
        body: 'Você leu se, senão se e senão como um computador: de cima para baixo, parando na primeira condição verdadeira.',
      }}>
      <View style={styles.head}>
        <Text variant="bodyStrong" style={styles.flex}>
          As regras
        </Text>
        <ListenButton text={lines.join('. ')} />
      </View>
      <CodeBlock lines={lines} lang="pseudo" lineStates={lineStates} testID="esteira-rules" />

      <NatalStage label={done ? 'Esteira vazia' : giftText(gift)}>
        <View style={styles.belt}>
          {!done ? (
            <Animated.View key={gift.id} entering={FadeInLeft.duration(260)} style={styles.gift} testID="esteira-gift">
              <GiftBox
                color={namedColor(n, gift.color)}
                ribbon={gift.color === 'dourado' ? n.red : n.gold}
                size={SIZE_PX[gift.size]}
                fragile={gift.fragile}
              />
              <View style={styles.tags}>
                <View style={[styles.tag, { backgroundColor: n.snow }]}>
                  <Text variant="small" color={n.night}>{`${gift.weight} kg`}</Text>
                </View>
                <View style={[styles.tag, { backgroundColor: n.snow }]}>
                  <Text variant="small" color={n.night}>
                    {SIZE_NAMES[gift.size]}
                  </Text>
                </View>
                {gift.fragile ? (
                  <View style={[styles.tag, { backgroundColor: n.red }]}>
                    <Feather size={12} color="#FFFFFF" />
                    <Text variant="small" color="#FFFFFF">
                      frágil
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text variant="caption" color={n.onNight}>
                {`cor: ${gift.color}`}
              </Text>
            </Animated.View>
          ) : (
            <Text variant="bodyStrong" color={n.onNight}>
              Todos os presentes foram enviados!
            </Text>
          )}
        </View>
        <Svg width="100%" height={14} viewBox="0 0 200 14" preserveAspectRatio="none">
          <Rect x={0} y={2} width={200} height={10} rx={5} fill={n.wood} />
          {[10, 40, 70, 100, 130, 160, 190].map((x) => (
            <Circle key={x} cx={x} cy={7} r={3} fill={n.snow} opacity={0.5} />
          ))}
        </Svg>
        <Text
          variant="small"
          color={n.onNight}
          testID="esteira-count">{`Presente ${Math.min(at + 1, belt.gifts.length)} de ${belt.gifts.length}`}</Text>
        {note && !done ? (
          <Text variant="caption" color={n.gold} accessibilityLiveRegion="polite" testID="esteira-note">
            {note}
          </Text>
        ) : null}
      </NatalStage>

      <View style={styles.chutes}>
        {belt.chutes.map((ch) => (
          <Pressable
            key={ch.id}
            testID={`esteira-to-${ch.id}`}
            accessibilityRole="button"
            accessibilityLabel={`Mandar para ${ch.label}`}
            disabled={done || miss !== null}
            onPress={() => send(ch.id)}
            style={(s) => [
              styles.chute,
              {
                borderColor: c.borderStrong,
                backgroundColor: s.pressed || isHovered(s) ? c.surfacePressed : c.surface,
              },
              (done || miss !== null) && { opacity: 0.5 },
            ]}>
            <Text variant="bodyStrong" align="center">
              {ch.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  belt: { minHeight: 150, alignItems: 'center', justifyContent: 'center' },
  gift: { alignItems: 'center', gap: space.xs },
  tags: { flexDirection: 'row', gap: space.xs },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    borderRadius: radius.full,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
  },
  chutes: { flexDirection: 'row', gap: space.sm },
  chute: {
    flex: 1,
    paddingVertical: space.lg,
    paddingHorizontal: space.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
});
