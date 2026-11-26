import { Link2, Mail, MessageCircle, ShieldAlert, ShieldCheck, Smartphone } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import type { PhishingLevel } from '@/domain/games/phishing';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const CHANNEL = { email: { Icon: Mail, name: 'E-mail' }, sms: { Icon: Smartphone, name: 'SMS' }, chat: { Icon: MessageCircle, name: 'Conversa' } };

/**
 * Golpe ou Não?: uma mensagem inventada, do jeito que chega no celular. A pessoa decide se é
 * golpe; ao acertar, vê as pistas que denunciam (ou que mostram que é segura).
 */
export default function PhishingGame() {
  const run = useGameRun<PhishingLevel>('phishing', (l) => l.messages.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<PhishingLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const item = run.level.messages[run.index];
  const [chosen, setChosen] = useState<boolean | null>(null);
  const [tries, setTries] = useState(0);
  const solved = chosen === item.scam;
  const { Icon, name } = CHANNEL[item.channel];

  const pick = (scam: boolean) => {
    if (solved) return;
    const right = scam === item.scam;
    if (tries === 0) run.answer(right);
    setChosen(scam);
    if (right) {
      haptic.success();
      run.solve();
    } else {
      haptic.error();
      setTries((t) => t + 1);
      run.miss();
    }
  };

  const footer = solved ? (
    <SolvedPanel run={run} title={spoken.phishing.right} body={item.explanation} />
  ) : chosen !== null ? (
    <MissPanel tries={tries} title={spoken.phishing.wrong} body={spoken.phishing.wrongBody} hint={item.hint} onRetry={() => setChosen(null)} />
  ) : (
    <View style={styles.choices}>
      <Button label="É golpe" icon={ShieldAlert} variant="secondary" onPress={() => pick(true)} testID="phishing-scam" style={styles.flex} />
      <Button label="É seguro" icon={ShieldCheck} variant="outline" onPress={() => pick(false)} testID="phishing-safe" style={styles.flex} />
    </View>
  );

  return (
    <GameScreen
      run={run}
      tip={spoken.phishing.tip}
      footer={footer}
      unit="Mensagem"
      summary={{
        title: 'Olho vivo!',
        body: 'Pressa, prêmio do nada, pedido de senha, código ou dinheiro: esses são os sinais. Na dúvida, não clique e confirme pelo caminho oficial.',
      }}>
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]} testID="phishing-message">
        <View style={styles.head}>
          <Icon size={18} color={c.textMuted} />
          <Text variant="caption" color="textMuted">
            {name}
          </Text>
          <View style={styles.flex} />
          <ListenButton text={spoken.phishing.question(item)} />
        </View>
        <Text variant="callout" style={read('callout')}>
          De: {item.from}
        </Text>
        {item.subject ? (
          <Text variant="subheading" style={read('subheading')}>
            {item.subject}
          </Text>
        ) : null}
        <Text variant="body" style={read('body')}>
          {item.body}
        </Text>
        {item.link ? (
          <View style={[styles.link, { backgroundColor: c.surfaceMuted }]}>
            <Link2 size={16} color={c.primary} />
            <Text variant="callout" color={c.primary} style={styles.flex}>
              {item.link}
            </Text>
          </View>
        ) : null}
      </View>

      {solved ? (
        <View style={styles.clues} testID="phishing-clues">
          <Text variant="subheading">{item.scam ? 'As pistas do golpe' : 'Por que é seguro'}</Text>
          {item.clues.map((clue) => (
            <View key={clue} style={styles.clue}>
              {item.scam ? <ShieldAlert size={16} color={c.danger} /> : <ShieldCheck size={16} color={c.success} />}
              <Text variant="callout" style={[styles.flex, read('callout')]}>
                {clue}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: space.lg, gap: space.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  link: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.sm, borderRadius: radius.sm },
  choices: { flexDirection: 'row', gap: space.md },
  clues: { gap: space.sm },
  clue: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
});
