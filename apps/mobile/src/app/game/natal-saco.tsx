import { CheckCheck, Heart, Weight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { NatalStage, useNatal } from '@/components/natal/kit';
import { ToyIcon } from '@/components/natal/ToyIcon';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/Progress';
import { Text } from '@/components/ui/Text';
import { bestPick, type SackLevel, total } from '@/domain/games/natal/saco';
import { spoken } from '@/domain/spoken';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Saco do Noel: a pessoa põe e tira presentes do saco. O peso não pode passar do limite;
 * fechar o saco compara a alegria com a melhor escolha possível.
 */
export default function SacoGame() {
  const run = useGameRun<SackLevel>('natal-saco', (l) => l.sacks.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<SackLevel> }) {
  const { c } = useTheme();
  const n = useNatal();
  const sack = run.level.sacks[run.index];
  const [picked, setPicked] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [tries, setTries] = useState(0);
  const now = total(sack.gifts, picked);
  const best = bestPick(sack);
  const solved = checked && now.joy === best.joy;
  const t = spoken.natal.saco;

  const toggle = (id: string) => {
    if (checked) return;
    const g = sack.gifts.find((x) => x.id === id)!;
    const has = picked.includes(id);
    if (!has && now.weight + g.weight > sack.capacity) {
      haptic.error();
      return;
    }
    haptic.tap();
    setPicked((p) => (has ? p.filter((x) => x !== id) : [...p, id]));
  };
  const close = () => {
    const right = now.joy === best.joy;
    if (tries === 0) run.answer(right);
    setChecked(true);
    if (right) {
      haptic.success();
      run.solve();
    } else {
      haptic.error();
      setTries((x) => x + 1);
      run.miss();
    }
  };

  const footer = solved ? (
    <SolvedPanel run={run} title={t.right} body={sack.explanation} />
  ) : checked ? (
    <MissPanel tries={tries} title={t.wrong} body={t.wrongBody(now.joy, best.joy)} hint={sack.hint} onRetry={() => setChecked(false)} />
  ) : (
    <Button label="Fechar o saco" leadingIcon={CheckCheck} onPress={close} disabled={picked.length === 0} testID="saco-close" />
  );

  const fill = now.weight / sack.capacity;

  return (
    <GameScreen
      run={run}
      tip={t.tip}
      footer={footer}
      unit="Saco"
      summary={{
        title: 'Saco otimizado!',
        body: 'Escolher o melhor conjunto dentro de um limite é otimização: serve para montar caminhões, mochilas, orçamentos e até a memória do computador.',
      }}>
      <NatalStage label={`Saco com ${now.weight} de ${sack.capacity} quilos e ${now.joy} de alegria`}>
        <View style={styles.sackRow}>
          <Svg width={96} height={110} viewBox="0 0 60 70">
            <Path d="M14 18 Q4 40 8 60 Q30 72 52 60 Q56 40 46 18 Z" fill={n.redDeep} />
            <Rect x={8} y={60 - 42 * Math.min(1, fill)} width={44} height={42 * Math.min(1, fill)} fill={n.red} opacity={0.9} />
            <Path d="M14 18 Q4 40 8 60 Q30 72 52 60 Q56 40 46 18 Z" fill="none" stroke={n.snow} strokeWidth={1.5} />
            <Path d="M14 18 Q30 10 46 18" stroke={n.gold} strokeWidth={3} fill="none" />
            <Path d="M24 14 Q30 4 36 14" stroke={n.gold} strokeWidth={2.5} fill="none" />
          </Svg>
          <View style={styles.meters}>
            <View style={styles.meter}>
              <Weight size={16} color={n.onNight} />
              <Text variant="bodyStrong" color={n.onNight} testID="saco-weight">{`${now.weight} de ${sack.capacity} kg`}</Text>
            </View>
            <ProgressBar value={fill} height={8} color={fill >= 1 ? n.gold : n.green} label="Peso no saco" />
            <View style={styles.meter}>
              <Heart size={16} color={n.red} fill={n.red} />
              <Text variant="bodyStrong" color={n.onNight} testID="saco-joy">{`${now.joy} de alegria`}</Text>
            </View>
          </View>
        </View>
      </NatalStage>

      <View style={styles.gifts}>
        {sack.gifts.map((g) => {
          const on = picked.includes(g.id);
          const fits = on || now.weight + g.weight <= sack.capacity;
          return (
            <Pressable
              key={g.id}
              testID={`saco-gift-${g.id}`}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on, disabled: !fits || checked }}
              accessibilityLabel={`${g.name}: ${g.weight} quilos, ${g.joy} de alegria${fits ? '' : '. Não cabe'}`}
              onPress={() => toggle(g.id)}
              style={[
                styles.gift,
                {
                  borderColor: on ? n.green : c.border,
                  backgroundColor: on ? c.successSoft : c.surface,
                  opacity: fits || on ? 1 : 0.45,
                },
              ]}>
              <ToyIcon toy={g.icon} size={40} />
              <Text variant="bodyStrong" numberOfLines={1}>
                {g.name}
              </Text>
              <Text variant="small" color="textMuted">{`${g.weight} kg`}</Text>
              <View style={styles.joy}>
                <Heart size={12} color={n.red} fill={n.red} />
                <Text variant="small">{g.joy}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  sackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    justifyContent: 'center',
  },
  meters: { flex: 1, maxWidth: 220, gap: space.sm },
  meter: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  gifts: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  gift: {
    width: 104,
    alignItems: 'center',
    gap: 2,
    borderWidth: 2,
    borderRadius: radius.lg,
    paddingVertical: space.sm,
  },
  joy: { flexDirection: 'row', alignItems: 'center', gap: 2 },
});
