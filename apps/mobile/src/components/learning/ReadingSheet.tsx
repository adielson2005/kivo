import { StyleSheet, View } from 'react-native';

import { ListenButton } from '@/components/learning/ListenButton';
import { MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Choice';
import { ListGroup, SwitchRow } from '@/components/ui/List';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { useReading } from '@/hooks/useReading';
import { type ReadingScale, usePreferences, type VoiceSpeed } from '@/store/preferences';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type ScaleKey = '1' | '1.15' | '1.3';
type SpeedKey = '0.85' | '1' | '1.15';

/** Ajustes de leitura: tamanho do texto, leitura facilitada e velocidade da voz. Valem para aulas, provas e jogos. */
export function ReadingSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { c } = useTheme();
  const { scale, easy, prose } = useReading();
  return (
    <Sheet visible={visible} onClose={onClose} label="Ajustes de leitura" footer={<Button label="Pronto" onPress={onClose} testID="reading-done" />}>
      <ReadingControls />
      <View style={[styles.preview, { backgroundColor: c.surfaceMuted }]}>
        <Text variant="eyebrow" color="textMuted">
          Prévia
        </Text>
        <Text style={prose()}>Um algoritmo é uma lista de passos, em ordem, para resolver um problema.</Text>
      </View>
      {scale === 1 && !easy ? null : (
        <Text variant="caption" color="textMuted">
          Você pode mudar isso a qualquer momento em Perfil → Leitura.
        </Text>
      )}
    </Sheet>
  );
}

/** Os controles em si — usados também no Perfil. */
export function ReadingControls({ withTitle = true }: { withTitle?: boolean }) {
  const set = usePreferences((s) => s.set);
  const scale = usePreferences((s) => s.readingScale);
  const easy = usePreferences((s) => s.easyReading);
  const speed = usePreferences((s) => s.voiceSpeed);
  return (
    <View style={styles.controls}>
      {withTitle ? (
        <>
          <Text variant="title">Leitura do seu jeito</Text>
          <MascotTip
            face="happy"
            size={40}
            text="Texto maior e mais espaçado ajuda muita gente a ler com menos esforço. Escolha o que for mais confortável."
          />
        </>
      ) : null}
      <Text variant="eyebrow" color="textMuted">
        Tamanho do texto
      </Text>
      <Segmented<ScaleKey>
        label="Tamanho do texto"
        value={String(scale) as ScaleKey}
        onChange={(v) => set({ readingScale: Number(v) as ReadingScale })}
        options={[
          { value: '1', label: 'Normal' },
          { value: '1.15', label: 'Grande' },
          { value: '1.3', label: 'Maior' },
        ]}
      />
      <ListGroup inset={false}>
        <SwitchRow
          title="Leitura facilitada"
          subtitle="Mais espaço entre letras e linhas. Ajuda quem tem dislexia ou cansa ao ler."
          value={easy}
          onChange={(v) => set({ easyReading: v })}
          testID="reading-easy"
        />
      </ListGroup>
      <Text variant="eyebrow" color="textMuted">
        Velocidade da voz
      </Text>
      <Segmented<SpeedKey>
        label="Velocidade da voz"
        value={String(speed) as SpeedKey}
        onChange={(v) => set({ voiceSpeed: Number(v) as VoiceSpeed })}
        options={[
          { value: '0.85', label: 'Devagar' },
          { value: '1', label: 'Normal' },
          { value: '1.15', label: 'Rápida' },
        ]}
      />
      <ListenButton
        label="Ouvir um exemplo"
        text="Um algoritmo é uma lista de passos, em ordem, para resolver um problema."
        testID="voice-sample"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  controls: { gap: space.md },
  preview: { borderRadius: radius.md, padding: space.lg, gap: space.xs },
});
