import { Lock, LockOpen, ShieldAlert, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FeedbackPanel } from '@/components/learning/Feedback';
import { GameScreen, MissPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { useNatal } from '@/components/natal/kit';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { CHANNEL_NAMES, isScam, type LinkLevel, parseLink } from '@/domain/games/natal/golpe';
import { spoken, withXp } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Step = 'owner' | 'decide' | 'done';

/**
 * Promoção ou Golpe?: a mensagem chega num celular. Primeiro, a pessoa toca no pedaço do
 * endereço que é o dono do link; depois decide se é a loja de verdade ou golpe.
 */
export default function GolpeGame() {
  const run = useGameRun<LinkLevel>('natal-golpe', (l) => l.cases.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<LinkLevel> }) {
  const { c } = useTheme();
  const n = useNatal();
  const { read } = useReading();
  const k = run.level.cases[run.index];
  const link = parseLink(k.url)!;
  const scam = isScam(k);
  const [step, setStep] = useState<Step>('owner');
  const [tapped, setTapped] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [tries, setTries] = useState(0);
  const [answered, setAnswered] = useState(false);
  const t = spoken.natal.golpe;

  const first = (right: boolean) => {
    if (!answered) {
      run.answer(right);
      setAnswered(true);
    }
  };
  const tapLabel = (i: number) => {
    if (step !== 'owner' || tapped !== null) return;
    const right = i === link.owner;
    setTapped(i);
    if (right) {
      haptic.tap();
      setStep('decide');
    } else {
      haptic.error();
      first(false);
      setTries((x) => x + 1);
      run.miss();
    }
  };
  const decide = (saysScam: boolean) => {
    const right = saysScam === scam;
    first(right);
    setVerdict(saysScam);
    if (right) {
      haptic.success();
      setStep('done');
      run.solve();
    } else {
      haptic.error();
      setTries((x) => x + 1);
      run.miss();
    }
  };

  const ownerWrong = step === 'owner' && tapped !== null;
  const verdictWrong = step === 'decide' && verdict !== null;
  const footer =
    step === 'done' ? (
      <FeedbackPanel
        testID="game-feedback"
        status="correct"
        title={run.lastItem ? withXp(t.right, run.gained) : t.right}
        body={run.lastItem ? `${k.explanation} ${run.level.success}` : k.explanation}
        actionLabel={run.nextLabel}
        onAction={run.next}
      />
    ) : ownerWrong ? (
      <MissPanel tries={tries} title={t.ownerWrong} body={t.ownerWrongBody} hint={k.hint} onRetry={() => setTapped(null)} />
    ) : verdictWrong ? (
      <MissPanel tries={tries} title={t.wrong} body={k.explanation} hint={k.hint} onRetry={() => setVerdict(null)} />
    ) : step === 'decide' ? (
      <View style={styles.decide}>
        <View style={styles.flex}>
          <Button label="Loja de verdade" variant="outline" leadingIcon={ShieldCheck} onPress={() => decide(false)} testID="golpe-legit" />
        </View>
        <View style={styles.flex}>
          <Button label="É golpe" leadingIcon={ShieldAlert} onPress={() => decide(true)} testID="golpe-scam" />
        </View>
      </View>
    ) : null;

  return (
    <GameScreen
      run={run}
      tip={t.tip}
      footer={footer}
      unit="Mensagem"
      summary={{
        title: 'Natal sem golpe!',
        body: 'Achar o dono do link é a melhor defesa contra páginas falsas. Ensine isso para a família: no fim do ano, os golpes aumentam.',
      }}>
      <View style={[styles.phone, { backgroundColor: n.night }]}>
        <View style={styles.phoneHead}>
          <Text variant="small" color={n.onNight}>
            {CHANNEL_NAMES[k.channel]}
          </Text>
          <ListenButton text={t.question(k.from, k.message, k.url)} />
        </View>
        <View style={[styles.bubble, { backgroundColor: c.surface }]}>
          <Text variant="caption" color="textMuted">
            {k.from}
          </Text>
          <Text variant="body" style={read('body')}>
            {k.message}
          </Text>
          <Text variant="callout" color={c.primary} style={styles.url} testID="golpe-url">
            {k.url}
          </Text>
        </View>
      </View>

      <Text variant="bodyStrong">
        {step === 'owner' ? 'Toque no pedaço que diz quem é o dono do link:' : 'O endereço, pedaço por pedaço:'}
      </Text>
      <View style={[styles.address, { borderColor: c.border }]}>
        {link.scheme === 'https' ? <Lock size={14} color={c.textMuted} /> : <LockOpen size={14} color={c.danger} />}
        <Text variant="code" color="textMuted">{`${link.scheme}://`}</Text>
        {link.labels.map((label, i) => {
          const owner = step !== 'owner' && i === link.owner;
          const wrongTap = ownerWrong && tapped === i;
          const suffix = i > link.owner;
          return (
            <View key={i} style={styles.labelRow}>
              <Pressable
                testID={`golpe-label-${i}`}
                accessibilityRole="button"
                accessibilityLabel={`Pedaço ${label}`}
                disabled={step !== 'owner' || tapped !== null}
                onPress={() => tapLabel(i)}
                style={[
                  styles.label,
                  {
                    backgroundColor: owner ? (scam ? c.dangerSoft : c.successSoft) : wrongTap ? c.dangerSoft : c.surfaceMuted,
                    borderColor: owner ? (scam ? c.danger : c.success) : wrongTap ? c.danger : 'transparent',
                  },
                ]}>
                <Text variant="code" color={suffix && step !== 'owner' ? 'textMuted' : 'text'}>
                  {label}
                </Text>
              </Pressable>
              {i < link.labels.length - 1 ? (
                <Text variant="code" color="textMuted">
                  .
                </Text>
              ) : null}
            </View>
          );
        })}
        {link.path ? (
          <Text variant="code" color="textMuted">
            {link.path}
          </Text>
        ) : null}
      </View>
      {step !== 'owner' ? (
        <Text variant="callout" testID="golpe-owner">{`${t.ownerRight} Dono: ${link.domain}. Site oficial: ${k.official}.`}</Text>
      ) : null}
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  phone: { borderRadius: radius.xl, padding: space.md, gap: space.sm },
  phoneHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bubble: { borderRadius: radius.lg, padding: space.md, gap: 4 },
  url: { textDecorationLine: 'underline' },
  address: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 2,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.sm,
  },
  labelRow: { flexDirection: 'row', alignItems: 'center' },
  label: {
    borderRadius: radius.xs,
    borderWidth: 1.5,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  decide: { flexDirection: 'row', gap: space.sm },
});
