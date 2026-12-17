import { useRouter } from 'expo-router';
import { ArrowRight, Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { MascotTip } from '@/components/mascot/Mascot';
import { CheckRow } from '@/components/ui/CheckRow';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Section, TextLink } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { firstJobItemCount, firstJobSteps } from '@/content/firstJob';
import { useFirstJob } from '@/store/firstJob';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Trilha Primeiro Emprego em Tech: guia prático em 7 etapas, com checklist que a pessoa
 * marca conforme avança. Foco em quem busca o primeiro trampo, incl. comunidades.
 */
export default function FirstJobScreen() {
  const router = useRouter();
  const { c } = useTheme();
  const done = useFirstJob((s) => s.done);
  const toggle = useFirstJob((s) => s.toggle);

  const completed = Object.keys(done).length;
  const ratio = firstJobItemCount > 0 ? completed / firstJobItemCount : 0;
  const allDone = completed >= firstJobItemCount;

  return (
    <Screen topBar={<TopBar title="Primeiro emprego em tech" />} gap={space['2xl']}>
      <MascotTip
        text={
          allDone
            ? 'Você percorreu o caminho todo! Agora é se candidatar com confiança — e voltar aqui sempre que precisar de um empurrão.'
            : 'Vou te guiar do zero até estar pronto para se candidatar. Marque cada passo conforme avança — no seu tempo, sem pressa.'
        }
        face={allDone ? 'joy' : 'happy'}
        size={56}
      />

      <View style={[styles.progress, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={styles.progressHead}>
          <Text variant="subheading">Seu progresso</Text>
          <Text variant="caption" color="textMuted">
            {completed}/{firstJobItemCount}
          </Text>
        </View>
        <ProgressBar value={ratio} label={`${completed} de ${firstJobItemCount} passos concluídos`} color={allDone ? c.successFill : c.accent} />
      </View>

      {firstJobSteps.map((step) => {
        const stepDone = step.items.every((i) => done[i.id]);
        return (
          <Section key={step.id} title={step.title}>
            <Text variant="callout" color="textMuted" style={styles.summary}>
              {step.summary}
            </Text>
            <View style={[styles.stepCard, { backgroundColor: c.surface, borderColor: stepDone ? c.successFill : c.border }]}>
              {step.items.map((item, i) => (
                <View key={item.id} style={[styles.item, i > 0 && { borderTopColor: c.border, borderTopWidth: StyleSheet.hairlineWidth }]}>
                  <CheckRow
                    checked={!!done[item.id]}
                    onChange={() => toggle(item.id)}
                    accessibilityLabel={`${item.title}. ${item.detail}`}
                    testID={`firstjob-${item.id}`}>
                    <View style={styles.itemText}>
                      <Text variant="bodyStrong">{item.title}</Text>
                      <Text variant="caption" color="textMuted">
                        {item.detail}
                      </Text>
                    </View>
                  </CheckRow>
                  {item.href ? (
                    <View style={styles.itemLink}>
                      <TextLink label={item.hrefLabel ?? 'Abrir'} onPress={() => router.push(item.href!)} />
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          </Section>
        );
      })}

      <View style={[styles.closing, { backgroundColor: c.accentSoft }]}>
        {allDone ? <Check size={18} color={c.accent} strokeWidth={3} /> : null}
        <Text variant="caption" color="textMuted" style={styles.flex}>
          Este guia não promete emprego — ele te deixa pronto. O caminho é seu, e a Kivo caminha junto.
        </Text>
      </View>

      <Button label="Abrir meu portfólio" icon={ArrowRight} onPress={() => router.push('/portfolio')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  progress: { borderWidth: 1, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  progressHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summary: { marginBottom: space.sm },
  stepCard: { borderWidth: 1, borderRadius: radius.lg, paddingHorizontal: space.lg },
  item: { paddingVertical: space.md, gap: space.xs },
  itemText: { flex: 1, gap: 2 },
  itemLink: { marginLeft: 36 },
  closing: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.lg, borderRadius: radius.lg },
});
