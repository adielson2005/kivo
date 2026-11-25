import { Check, KeyRound, Minus, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { type CipherLevel, encrypt, isKey, keyExample, shiftText } from '@/domain/games/cipher';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Código Secreto: a cifra de César. Cada letra andou N casas no alfabeto; a pessoa gira a
 * chave e vê o texto voltando ao normal. Nas primeiras fases a chave é dada; depois, só
 * lendo dá para saber quando acertou.
 */
export default function CipherGame() {
  const run = useGameRun<CipherLevel>('cipher', (l) => l.messages.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<CipherLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const message = run.level.messages[run.item];
  const secret = encrypt(message);
  const [dial, setDial] = useState(0);
  const [result, setResult] = useState<'right' | 'wrong' | null>(null);
  const [tries, setTries] = useState(0);
  const solved = result === 'right';
  const preview = shiftText(secret, -dial);

  const turn = (by: number) => {
    if (solved) return;
    haptic.tap();
    setResult(null);
    setDial((d) => (d + by + 26) % 26);
  };

  const confirm = () => {
    const right = isKey(message, dial);
    if (tries === 0) run.answer(right);
    setResult(right ? 'right' : 'wrong');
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
    <SolvedPanel run={run} title={spoken.cipher.right} body={`A chave era ${message.shift} (${keyExample(message.shift)}). ${message.explanation}`} />
  ) : result === 'wrong' ? (
    <MissPanel tries={tries} title={spoken.cipher.wrong} body={spoken.cipher.wrongBody} hint={message.hint} onRetry={() => setResult(null)} />
  ) : (
    <Button label="Conferir" icon={Check} onPress={confirm} testID="cipher-check" />
  );

  return (
    <GameScreen
      run={run}
      tip={spoken.cipher.tip}
      footer={footer}
      unit="Mensagem"
      summary={{
        title: 'Mensagens decifradas!',
        body: 'Trocar letras por uma chave é a ideia de toda criptografia. A de César cai em 25 tentativas; as de hoje usam chaves tão grandes que nem um supercomputador testa todas.',
      }}>
      <View style={[styles.card, { backgroundColor: c.codeBg }]}>
        <Text variant="small" style={{ color: c.codeComment }}>
          Mensagem interceptada
        </Text>
        <Text variant="code" style={[styles.secret, { color: c.codeText }]} testID="cipher-secret">
          {secret}
        </Text>
      </View>

      {message.showKey ? (
        <View style={[styles.keyNote, { backgroundColor: c.accentSoft }]}>
          <KeyRound size={18} color={c.text} />
          <Text variant="callout" style={[styles.flex, read('callout')]}>
            A chave é {message.shift}: cada letra andou {message.shift} casas ({keyExample(message.shift)}).
          </Text>
        </View>
      ) : null}

      <View style={[styles.dial, { borderColor: c.border, backgroundColor: c.surface }]}>
        <IconButton icon={Minus} label="Chave menos um" onPress={() => turn(-1)} tone="surface" testID="cipher-minus" />
        <View style={styles.dialMid}>
          <Text variant="small" color="textMuted">
            Chave
          </Text>
          <Text variant="display" testID="cipher-dial">
            {dial}
          </Text>
        </View>
        <IconButton icon={Plus} label="Chave mais um" onPress={() => turn(1)} tone="surface" testID="cipher-plus" />
      </View>

      <View style={[styles.card, { borderWidth: 1, borderColor: solved ? c.success : c.border, backgroundColor: solved ? c.successSoft : c.surface }]}>
        <Text variant="small" color="textMuted">
          Decifrado com a chave {dial}
        </Text>
        <Text variant="code" style={styles.secret} testID="cipher-preview">
          {preview}
        </Text>
      </View>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: space.xs, padding: space.lg, borderRadius: radius.lg },
  secret: { fontSize: 20, lineHeight: 30, letterSpacing: 2 },
  keyNote: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.md },
  dial: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: space.md, borderRadius: radius.lg, borderWidth: 1 },
  dialMid: { alignItems: 'center' },
});
