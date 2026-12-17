import { useRouter } from 'expo-router';
import { Share2, Sparkles, Users } from 'lucide-react-native';
import { useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';

import { MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Choice';
import { ProgressBar } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { TopBar } from '@/components/ui/TopBar';
import { xpInLastDays } from '@/domain/mentor';
import { type MutiraoGoal, useCommunity } from '@/store/community';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const GOALS: { value: string; label: string }[] = [
  { value: '1000', label: '1.000' },
  { value: '2500', label: '2.500' },
  { value: '5000', label: '5.000' },
  { value: '10000', label: '10.000' },
];

/**
 * Mutirão da comunidade: um objetivo de estudo coletivo (comunidade, turma, grupo de amigos).
 * Local-first — acompanha a SUA contribuição da semana e ajuda a chamar a galera. Os totais de
 * cada participante se juntam quando o servidor de turmas estiver ligado.
 */
export default function CommunityScreen() {
  const router = useRouter();
  const { c } = useTheme();
  const mutirao = useCommunity((s) => s.mutirao);
  const join = useCommunity((s) => s.join);
  const leave = useCommunity((s) => s.leave);
  const activities = useProgress((s) => s.activities);

  const [name, setName] = useState('');
  const [goal, setGoal] = useState('2500');

  const myXp = xpInLastDays(activities, new Date());

  const invite = async (m: { name: string; weeklyGoalXp: number }) => {
    try {
      await Share.share({
        message:
          `Bora pro mutirão "${m.name}" na Kivo Lab! 🚀\n` +
          `Nossa meta é somar ${m.weeklyGoalXp.toLocaleString('pt-BR')} XP juntos nesta semana estudando tecnologia.\n` +
          `Baixa o app, estuda um pouco por dia e conta pro grupo!`,
      });
    } catch {
      // Cancelado — sem ação.
    }
  };

  if (!mutirao) {
    return (
      <Screen topBar={<TopBar title="Mutirão da comunidade" />} gap={space['2xl']}>
        <MascotTip
          text="Estudar junto rende mais! Crie um mutirão para a sua comunidade, turma ou grupo de amigos e combinem uma meta para a semana."
          face="happy"
          size={56}
        />
        <Section title="Criar um mutirão">
          <View style={styles.form}>
            <TextField
              label="Nome do mutirão"
              placeholder="Ex.: Comunidade do Jacarezinho"
              value={name}
              onChangeText={setName}
              maxLength={40}
              testID="community-name"
            />
            <Text variant="caption" color="textMuted">
              Meta de XP do grupo nesta semana
            </Text>
            <Segmented label="Meta semanal de XP" options={GOALS} value={goal} onChange={setGoal} />
            <Button
              label="Criar mutirão"
              disabled={name.trim().length < 2}
              onPress={() => join(name, Number(goal) as MutiraoGoal)}
              testID="community-create"
            />
          </View>
        </Section>
        <Text variant="small" color="textMuted" align="center">
          Por enquanto o mutirão acompanha a sua contribuição no seu aparelho. A soma de todos os participantes chega quando o servidor de turmas estiver ligado.
        </Text>
      </Screen>
    );
  }

  const ratio = mutirao.weeklyGoalXp > 0 ? myXp / mutirao.weeklyGoalXp : 0;

  return (
    <Screen topBar={<TopBar title="Mutirão da comunidade" />} gap={space['2xl']}>
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={styles.cardTop}>
          <View style={[styles.icon, { backgroundColor: c.accentSoft }]}>
            <Users size={22} color={c.accent} />
          </View>
          <View style={styles.flex}>
            <Text variant="eyebrow" color="textMuted">
              Mutirão
            </Text>
            <Text variant="heading" numberOfLines={2}>
              {mutirao.name}
            </Text>
          </View>
        </View>
        <Text variant="callout" color="textMuted">
          Meta do grupo: {mutirao.weeklyGoalXp.toLocaleString('pt-BR')} XP juntos nesta semana.
        </Text>
        <View style={styles.contrib}>
          <View style={styles.contribHead}>
            <Text variant="subheading">Sua contribuição</Text>
            <Text variant="bodyStrong" color="accent">
              {myXp.toLocaleString('pt-BR')} XP
            </Text>
          </View>
          <ProgressBar value={ratio} label={`Você somou ${myXp} XP de uma meta de ${mutirao.weeklyGoalXp} XP do grupo`} color={c.accent} />
          <Text variant="small" color="textMuted">
            Cada passo seu conta. Estude um pouco por dia para o mutirão avançar.
          </Text>
        </View>
      </View>

      <Button label="Convidar a comunidade" icon={Share2} onPress={() => invite(mutirao)} testID="community-invite" />

      <View style={[styles.note, { backgroundColor: c.accentSoft }]}>
        <Sparkles size={16} color={c.accent} />
        <Text variant="caption" color="textMuted" style={styles.flex}>
          Os totais de cada participante se juntam quando o servidor de turmas estiver ligado. Por ora, cada um acompanha a própria parte.
        </Text>
      </View>

      <Button label="Continuar estudando" variant="secondary" onPress={() => router.push('/mentor')} />
      <Button label="Sair do mutirão" variant="quiet" onPress={leave} testID="community-leave" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  form: { gap: space.md },
  card: { borderWidth: 1, borderRadius: radius.xl, padding: space.xl, gap: space.md },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  icon: { width: 48, height: 48, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  contrib: { gap: space.sm, marginTop: space.xs },
  contribHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  note: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.lg, borderRadius: radius.lg },
});
