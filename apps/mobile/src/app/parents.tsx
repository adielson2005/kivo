import { useRouter } from 'expo-router';
import { ChevronRight, EyeOff, FileText, Lock, ShieldCheck, Trophy } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Mascot } from '@/components/mascot/Mascot';
import { IconTile, ListGroup, ListRow, SwitchRow } from '@/components/ui/List';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { useStats } from '@/hooks/useTrack';
import { usePreferences } from '@/store/preferences';
import { useProfile } from '@/store/profile';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Área dos responsáveis (versão do protótipo). O vínculo com a conta do
 * responsável, o consentimento e os relatórios chegam com a autenticação (Fase 5).
 */
export default function ParentsScreen() {
  const { c, tone } = useTheme();
  const router = useRouter();
  const kids = useProfile((s) => s.ageGroup === 'kids');
  const prefs = usePreferences();
  const stats = useStats();

  return (
    <Screen topBar={<TopBar title="Área dos responsáveis" fallbackHref="/profile" />} gap={space['2xl']}>
      <View style={[styles.hero, { backgroundColor: c.surfaceMuted }]}>
        <Mascot pose="point" size={96} />
        <View style={styles.flex}>
          <Text variant="heading">Aprendizado com segurança</Text>
          <Text variant="callout" color="textMuted">
            {kids
              ? 'Este perfil está configurado para crianças: linguagem simples e sem rankings públicos.'
              : 'Quando o perfil é de uma criança, estas proteções ficam ativas por padrão.'}
          </Text>
        </View>
      </View>

      <Section eyebrow="Resumo da semana">
        <View style={[styles.stats, { borderColor: c.border }]}>
          {[
            { n: stats.lessons, l: 'aulas' },
            { n: stats.gameLevels, l: 'fases de jogo' },
            { n: stats.streak, l: 'dias seguidos' },
          ].map((s, i) => (
            <View key={s.l} style={[styles.stat, i > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: c.border }]}>
              <Text variant="heading">{s.n}</Text>
              <Text variant="small" color="textMuted">
                {s.l}
              </Text>
            </View>
          ))}
        </View>
        <ListGroup>
          <ListRow
            title="Relatório da semana"
            subtitle="Resumo acolhedor do progresso, pronto para compartilhar"
            leading={<IconTile bg={tone('career').soft}><FileText size={18} color={tone('career').ink} /></IconTile>}
            trailing={<ChevronRight size={18} color={c.textSubtle} />}
            onPress={() => router.push('/parents-report')}
            testID="parents-report-open"
          />
        </ListGroup>
      </Section>

      <Section eyebrow="Proteções">
        <ListGroup>
          <ListRow
            title="Sem rankings públicos"
            subtitle="Crianças nunca aparecem em rankings junto com adultos."
            leading={<IconTile bg={tone('data').soft}><Trophy size={18} color={tone('data').ink} /></IconTile>}
          />
          <ListRow
            title="Dados mínimos"
            subtitle="Só um apelido opcional. Nada é enviado a provedores de IA sem necessidade."
            leading={<IconTile bg={tone('data').soft}><EyeOff size={18} color={tone('data').ink} /></IconTile>}
          />
          <ListRow
            title="Sem compras pelo app da criança"
            subtitle="Assinaturas exigirão confirmação do responsável."
            leading={<IconTile bg={tone('data').soft}><Lock size={18} color={tone('data').ink} /></IconTile>}
          />
        </ListGroup>
      </Section>

      <Section eyebrow="Ajustes">
        <ListGroup>
          <SwitchRow
            title="Lembretes de estudo"
            subtitle="No máximo um por dia"
            value={prefs.notifications}
            onChange={(v) => prefs.set({ notifications: v })}
          />
        </ListGroup>
      </Section>

      <View style={[styles.note, { borderColor: c.border }]}>
        <ShieldCheck size={18} color={c.success} />
        <Text variant="caption" color="textMuted" style={styles.flex}>
          Em breve: vínculo da conta do responsável com consentimento (LGPD) e exclusão de dados a pedido. O relatório da semana já está disponível acima.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { flexDirection: 'row', gap: space.lg, alignItems: 'center', padding: space.lg, borderRadius: radius.lg },
  stats: { flexDirection: 'row', borderWidth: 1, borderRadius: radius.lg, paddingVertical: space.md },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  note: { flexDirection: 'row', gap: space.md, alignItems: 'center', borderWidth: 1, borderRadius: radius.md, padding: space.lg },
});
