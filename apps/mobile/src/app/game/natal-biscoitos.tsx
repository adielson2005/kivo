import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { type NatalColors, NatalStage, useNatal } from '@/components/natal/kit';
import { Text } from '@/components/ui/Text';
import { claimText, culprits, liarsRule, liesIf, type MysteryLevel, type SuspectKind } from '@/domain/games/natal/biscoitos';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

function Character({ kind, n }: { kind: SuspectKind; n: NatalColors }) {
  const ink = '#2A2A33';
  return (
    <Svg width={64} height={64} viewBox="0 0 40 40">
      {kind === 'duende' ? (
        <G>
          <Path d="M10 16 L22 2 L30 16 Z" fill={n.green} />
          <Circle cx={22} cy={2.5} r={2.5} fill={n.snow} />
          <Circle cx={20} cy={22} r={10} fill="#F2C9A0" />
          <Path d="M8 18 L11 23 M32 18 L29 23" stroke="#F2C9A0" strokeWidth={3} strokeLinecap="round" />
          <Rect x={9} y={14} width={22} height={4} rx={2} fill={n.red} />
          <Circle cx={16.5} cy={22} r={1.4} fill={ink} />
          <Circle cx={23.5} cy={22} r={1.4} fill={ink} />
          <Path d="M17 27 Q20 29 23 27" stroke={ink} strokeWidth={1.2} fill="none" />
        </G>
      ) : kind === 'rena' ? (
        <G>
          <Path d="M12 12 L8 2 M10 7 L4 6 M28 12 L32 2 M30 7 L36 6" stroke={n.wood} strokeWidth={2.2} strokeLinecap="round" />
          <Ellipse cx={20} cy={22} rx={10} ry={12} fill={n.wood} />
          <Ellipse cx={20} cy={29} rx={6} ry={4.5} fill="#C99A72" />
          <Circle cx={20} cy={28} r={3} fill={n.red} />
          <Circle cx={16} cy={19} r={1.5} fill={ink} />
          <Circle cx={24} cy={19} r={1.5} fill={ink} />
        </G>
      ) : kind === 'gato' ? (
        <G>
          <Path d="M10 16 L11 5 L18 12 Z M30 16 L29 5 L22 12 Z" fill="#9AA4B5" />
          <Circle cx={20} cy={22} r={12} fill="#9AA4B5" />
          <Ellipse cx={15.5} cy={20} rx={1.6} ry={2.4} fill={n.green} />
          <Ellipse cx={24.5} cy={20} rx={1.6} ry={2.4} fill={n.green} />
          <Path d="M19 25 L21 25 L20 26.5 Z" fill={n.red} />
          <Path d="M8 25 H14 M26 25 H32 M8 28 L14 26 M32 28 L26 26" stroke={ink} strokeWidth={0.8} />
          <Rect x={11} y={31} width={18} height={3} rx={1.5} fill={n.red} />
        </G>
      ) : (
        <G>
          <Circle cx={20} cy={28} r={10} fill={n.snow} stroke="#C9CCD6" />
          <Circle cx={20} cy={13} r={8} fill={n.snow} stroke="#C9CCD6" />
          <Rect x={13} y={2} width={14} height={6} fill={ink} />
          <Rect x={10} y={7} width={20} height={2} fill={ink} />
          <Circle cx={17} cy={12} r={1.2} fill={ink} />
          <Circle cx={23} cy={12} r={1.2} fill={ink} />
          <Path d="M20 14 L26 15.5 L20 16 Z" fill="#F08A24" />
          <Rect x={12} y={19} width={16} height={3} rx={1.5} fill={n.red} />
        </G>
      )}
    </Svg>
  );
}

/**
 * Quem Comeu os Biscoitos?: cada suspeito tem um balão com a frase. A regra de cima diz
 * quantos mentem. Tocar num suspeito é acusar; errando, o retorno diz quantas mentiras haveria.
 */
export default function BiscoitosGame() {
  const run = useGameRun<MysteryLevel>('natal-biscoitos', (l) => l.mysteries.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<MysteryLevel> }) {
  const { c } = useTheme();
  const n = useNatal();
  const { read } = useReading();
  const m = run.level.mysteries[run.index];
  const [accused, setAccused] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const culprit = culprits(m)[0];
  const names = Object.fromEntries(m.suspects.map((s) => [s.id, s.name]));
  const solved = accused === culprit;
  const rule = liarsRule(m.liars, m.statements.length);
  const t = spoken.natal.biscoitos;
  const says = (id: string) => m.statements.find((s) => s.by === id);

  const accuse = (id: string) => {
    if (accused) return;
    if (tries === 0) run.answer(id === culprit);
    setAccused(id);
    if (id === culprit) {
      haptic.success();
      run.solve();
    } else {
      haptic.error();
      setTries((x) => x + 1);
      run.miss();
    }
  };

  const footer = solved ? (
    <SolvedPanel run={run} title={t.right} body={m.explanation} />
  ) : accused ? (
    <MissPanel
      tries={tries}
      title={t.wrong}
      body={`${t.wrongBody(names[accused], liesIf(m, accused))} ${rule}`}
      hint={m.hint}
      onRetry={() => setAccused(null)}
    />
  ) : null;

  const listen = `${m.suspects
    .map((s) => {
      const st = says(s.id);
      return st ? `${s.name} diz: ${claimText(st.claim, s.id, names)}` : `${s.name} ficou quieto.`;
    })
    .join(' ')} ${rule} Quem comeu os biscoitos?`;

  return (
    <GameScreen
      run={run}
      tip={t.tip}
      footer={footer}
      unit="Mistério"
      summary={{
        title: 'Detetive do Polo Norte!',
        body: 'Testar cada hipótese e conferir o que fica verdadeiro ou falso é lógica pura, a mesma que o computador usa em cada if.',
      }}>
      <View style={[styles.rule, { backgroundColor: c.warningSoft }]}>
        <Text variant="bodyStrong" style={[styles.flex, read('bodyStrong')]} testID="biscoitos-rule">
          {rule}
        </Text>
        <ListenButton text={listen} />
      </View>

      <NatalStage label="Os suspeitos e o pote de biscoitos vazio">
        <View style={styles.jar}>
          <Svg width={54} height={54} viewBox="0 0 40 40">
            <Rect x={8} y={10} width={24} height={26} rx={6} fill={n.sky} opacity={0.5} stroke={n.snow} />
            <Rect x={10} y={5} width={20} height={6} rx={2} fill={n.red} />
            <Circle cx={15} cy={32} r={2.4} fill={n.wood} />
          </Svg>
          <Text variant="caption" color={n.onNight}>
            Quem comeu os biscoitos?
          </Text>
        </View>
      </NatalStage>

      <View style={styles.suspects}>
        {m.suspects.map((s) => {
          const st = says(s.id);
          const wrong = accused === s.id && !solved;
          const right = accused === s.id && solved;
          return (
            <Pressable
              key={s.id}
              testID={`biscoitos-${s.id}`}
              accessibilityRole="button"
              accessibilityLabel={`${s.name}. ${st ? claimText(st.claim, s.id, names) : 'Não disse nada.'} Toque para acusar`}
              disabled={accused !== null}
              onPress={() => accuse(s.id)}
              style={(p) => [
                styles.card,
                {
                  borderColor: right ? c.success : wrong ? c.danger : c.border,
                  backgroundColor: p.pressed || isHovered(p) ? c.surfacePressed : c.surface,
                },
              ]}>
              <Character kind={s.kind} n={n} />
              <View style={styles.flex}>
                <Text variant="bodyStrong">{s.name}</Text>
                <View style={[styles.bubble, { backgroundColor: c.surfaceMuted }]}>
                  <Text variant="callout" style={read('callout')}>
                    {st ? `“${claimText(st.claim, s.id, names)}”` : '(não disse nada)'}
                  </Text>
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  rule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.md,
  },
  jar: { alignItems: 'center', gap: space.xs },
  suspects: { gap: space.sm },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderWidth: 1.5,
    borderRadius: radius.lg,
    padding: space.sm,
  },
  bubble: {
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    marginTop: 2,
  },
});
