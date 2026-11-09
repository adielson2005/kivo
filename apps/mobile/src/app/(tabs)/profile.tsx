import { useRouter } from 'expo-router';
import { Crown, LogIn, LogOut, ShieldCheck, Target, Trash2, Trophy, UserRound } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/art/Badge';
import { ReadingControls } from '@/components/learning/ReadingSheet';
import { MascotHead } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { Columns } from '@/components/ui/Columns';
import { Segmented } from '@/components/ui/Choice';
import { IconTile, ListGroup, ListRow, SwitchRow } from '@/components/ui/List';
import { ProgressBar } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { achievements } from '@/domain/achievements';
import { ageGroups } from '@/domain/profile';
import { useStats } from '@/hooks/useTrack';
import { useLibrary } from '@/store/library';
import { type TermLanguage, type ThemePreference, usePreferences } from '@/store/preferences';
import { useProfile } from '@/store/profile';
import { useProgress } from '@/store/progress';
import { useSession } from '@/store/session';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export default function ProfileScreen() {
  const router = useRouter();
  const { c, tone } = useTheme();
  const profile = useProfile();
  const prefs = usePreferences();
  const unlocked = useProgress((s) => s.achievements);
  const stats = useStats();
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const session = useSession((s) => s.session);
  const kids = profile.ageGroup === 'kids';
  const age = ageGroups.find((g) => g.id === profile.ageGroup);
  const initial = (profile.nickname.trim()[0] ?? 'K').toUpperCase();
  const unlockedCount = Object.keys(unlocked).length;

  const resetAll = () => {
    useProgress.getState().reset();
    useLibrary.getState().reset();
    setConfirmReset(false);
    useProfile.getState().reset();
    // Recomeçar de verdade: volta para a tela de entrada.
    useSession.getState().signOut();
  };

  return (
    <Screen gap={space['3xl']} width="wide">
      <Columns
        main={
          <>
            {/* Identidade */}
            <View style={styles.identity}>
              {kids ? (
                <MascotHead size={72} face="happy" label="Seu avatar: o mascote da Kivo Lab" />
              ) : (
                <View style={[styles.avatar, { backgroundColor: c.hero }]}>
                  <Text variant="title" color={c.onHero}>
                    {initial}
                  </Text>
                  <View style={[styles.avatarDot, { borderColor: c.bg }]} />
                </View>
              )}
              <View style={styles.flex}>
                <Text variant="title" accessibilityRole="header">
                  {profile.nickname || 'Seu perfil'}
                </Text>
                <Text variant="caption" color="textMuted">
                  {age ? `${age.label} · ` : ''}Plano Free
                </Text>
              </View>
            </View>

            {/* Nível */}
            <View style={[styles.level, { backgroundColor: c.surface, borderColor: c.border }]}>
              <View style={styles.levelHead}>
                <View>
                  <Text variant="eyebrow" color="textMuted">
                    Nível
                  </Text>
                  <Text variant="display">{stats.level.level}</Text>
                </View>
                <View style={styles.levelRight}>
                  <Text variant="stat">{stats.xp} XP</Text>
                  <Text variant="caption" color="textMuted">
                    faltam {stats.level.xpToNext} para o nível {stats.level.level + 1}
                  </Text>
                </View>
              </View>
              <ProgressBar value={stats.level.progress} height={10} color={c.accent} label="Progresso até o próximo nível" />
              <View style={styles.stats}>
                {[
                  { n: stats.streak, l: stats.streak === 1 ? 'dia seguido' : 'dias seguidos' },
                  { n: stats.lessons, l: 'aulas' },
                  { n: stats.gameLevels, l: 'fases' },
                  { n: stats.terms, l: 'termos' },
                ].map((s, i) => (
                  <View key={s.l} style={[styles.stat, i > 0 && { borderLeftColor: c.border, borderLeftWidth: StyleSheet.hairlineWidth }]}>
                    <Text variant="heading">{s.n}</Text>
                    <Text variant="small" color="textMuted" numberOfLines={1}>
                      {s.l}
                    </Text>
                  </View>
                ))}
              </View>
              <Text variant="small" color="textSubtle">
                XP vem de conhecimento demonstrado em aulas, jogos e desafios — nunca de pagamento.
              </Text>
            </View>

            {/* Conquistas */}
            <Section
              eyebrow={`Conquistas · ${unlockedCount}/${achievements.length}`}
              action={{ label: 'Ver todas', onPress: () => router.push({ pathname: '/missions', params: { tab: 'achievements' } }) }}>
              <View style={styles.badges}>
                {achievements.slice(0, 5).map((a) => (
                  <Badge key={a.id} shape={a.shape} glyph={a.glyph} category={a.category} size={56} locked={!unlocked[a.id]} />
                ))}
              </View>
            </Section>

            <ListGroup>
              <ListRow
                title="Missões"
                subtitle="Diárias, semanais e da sua trilha"
                leading={
                  <IconTile bg={c.accentSoft}>
                    <Target size={18} color={c.accent} />
                  </IconTile>
                }
                onPress={() => router.push('/missions')}
              />
              <ListRow
                title="Conquistas"
                subtitle={`${unlockedCount} desbloqueadas`}
                leading={
                  <IconTile bg={tone('logic').soft}>
                    <Trophy size={18} color={tone('logic').ink} />
                  </IconTile>
                }
                onPress={() => router.push({ pathname: '/missions', params: { tab: 'achievements' } })}
              />
              <ListRow
                title="Área dos responsáveis"
                subtitle={kids ? 'Acompanhe o progresso e ajuste a segurança' : 'Para famílias com crianças'}
                leading={
                  <IconTile bg={tone('data').soft}>
                    <ShieldCheck size={18} color={tone('data').ink} />
                  </IconTile>
                }
                onPress={() => router.push('/parents')}
              />
            </ListGroup>
          </>
        }
        side={
          <>
            {/* Configurações */}
            <Section eyebrow="Leitura">
              <ReadingControls withTitle={false} />
            </Section>

            <Section eyebrow="Aparência e acessibilidade">
              <Segmented<ThemePreference>
                label="Tema"
                value={prefs.theme}
                onChange={prefs.setTheme}
                options={[
                  { value: 'system', label: 'Sistema' },
                  { value: 'light', label: 'Claro' },
                  { value: 'dark', label: 'Escuro' },
                ]}
              />
              <ListGroup>
                <SwitchRow
                  title="Reduzir movimento"
                  subtitle="Desliga animações não essenciais"
                  value={prefs.reduceMotion}
                  onChange={(v) => prefs.set({ reduceMotion: v })}
                  testID="pref-reduce-motion"
                />
                <SwitchRow title="Retorno tátil" subtitle="Vibração leve ao acertar e errar" value={prefs.haptics} onChange={(v) => prefs.set({ haptics: v })} />
              </ListGroup>
            </Section>

            <Section eyebrow="Notificações e competição">
              <ListGroup>
                <SwitchRow
                  title="Lembretes de estudo"
                  subtitle="No máximo um por dia, no horário que você escolher"
                  value={prefs.notifications}
                  onChange={(v) => prefs.set({ notifications: v })}
                />
                <SwitchRow
                  title="Ranking e competição"
                  subtitle={kids ? 'Desligado para crianças: rankings públicos não misturam idades' : 'Mostrar sua posição em rankings opcionais'}
                  value={prefs.competition && !kids}
                  onChange={(v) => !kids && prefs.set({ competition: v })}
                />
              </ListGroup>
            </Section>

            <Section eyebrow="Idioma dos termos técnicos">
              <Text variant="caption" color="textMuted">
                Você estuda em português e consulta cada termo também em:
              </Text>
              <Segmented<TermLanguage>
                label="Idioma secundário do dicionário"
                value={prefs.termLanguage}
                onChange={(v) => prefs.set({ termLanguage: v })}
                options={[
                  { value: 'en', label: 'Inglês' },
                  { value: 'es', label: 'Espanhol' },
                  { value: 'fr', label: 'Francês' },
                  { value: 'zh', label: 'Mandarim' },
                ]}
              />
            </Section>

            <Section eyebrow="Conta">
              <ListGroup>
                {session?.kind === 'account' ? (
                  <>
                    <ListRow
                      title={session.name || 'Sua conta'}
                      subtitle={`${session.email} · conta só neste aparelho (protótipo)`}
                      leading={
                        <IconTile bg={c.primarySoft}>
                          <UserRound size={18} color={c.primary} />
                        </IconTile>
                      }
                      testID="profile-account"
                    />
                    <ListRow
                      title="Sair da conta"
                      subtitle="Seu progresso continua salvo neste aparelho."
                      leading={
                        <IconTile bg={c.surfaceMuted}>
                          <LogOut size={18} color={c.textMuted} />
                        </IconTile>
                      }
                      onPress={() => setConfirmSignOut(true)}
                      testID="profile-signout"
                    />
                  </>
                ) : (
                  <ListRow
                    title="Entrar ou criar conta"
                    subtitle="Você está como visitante. Seu progresso continua com você ao entrar."
                    leading={
                      <IconTile bg={c.accentSoft}>
                        <LogIn size={18} color={c.text} />
                      </IconTile>
                    }
                    onPress={() => router.push('/login')}
                    testID="profile-login"
                  />
                )}
              </ListGroup>
            </Section>

            <Section eyebrow="Plano">
              <ListGroup>
                <ListRow
                  title="Free"
                  subtitle="Todo o conhecimento fundamental é gratuito, para sempre."
                  meta={
                    <Text variant="caption" color="primary">
                      Comparar planos e gerenciar assinatura
                    </Text>
                  }
                  onPress={() => router.push('/plans')}
                  testID="profile-plans"
                  leading={
                    <IconTile bg={c.surfaceMuted}>
                      <Crown size={18} color={c.textMuted} />
                    </IconTile>
                  }
                />
              </ListGroup>
            </Section>

            <Pressable
              accessibilityRole="button"
              onPress={() => setConfirmReset(true)}
              style={({ pressed }) => [styles.danger, { borderColor: c.border, backgroundColor: pressed ? c.dangerSoft : 'transparent' }]}>
              <Trash2 size={18} color={c.danger} />
              <Text variant="bodyStrong" color="danger">
                Apagar progresso e recomeçar
              </Text>
            </Pressable>
          </>
        }
      />

      <Sheet visible={confirmSignOut} onClose={() => setConfirmSignOut(false)} label="Confirmar sair da conta">
        <MascotHead size={56} face="curious" />
        <Text variant="title">Sair da conta?</Text>
        <Text variant="body" color="textMuted">
          Você volta para a tela de entrada. Seu progresso, suas conquistas e sua biblioteca continuam salvos neste aparelho.
        </Text>
        <Button
          label="Sair"
          variant="secondary"
          leadingIcon={LogOut}
          onPress={() => {
            setConfirmSignOut(false);
            useSession.getState().signOut();
          }}
          testID="confirm-signout"
        />
        <Button label="Cancelar" variant="outline" onPress={() => setConfirmSignOut(false)} />
      </Sheet>

      <Sheet visible={confirmReset} onClose={() => setConfirmReset(false)} label="Confirmar apagar progresso">
        <Text variant="title">Apagar todo o progresso?</Text>
        <Text variant="body" color="textMuted">
          Isso remove XP, conquistas, missões, biblioteca e respostas do onboarding deste aparelho. Não dá para desfazer.
        </Text>
        <Button label="Sim, apagar tudo" variant="secondary" leadingIcon={Trash2} onPress={resetAll} testID="confirm-reset" />
        <Button label="Cancelar" variant="outline" onPress={() => setConfirmReset(false)} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  avatar: { width: 72, height: 72, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  avatarDot: { position: 'absolute', top: -4, right: -4, width: 20, height: 20, borderRadius: 10, backgroundColor: '#FF7A2F', borderWidth: 3 },
  level: { borderWidth: 1, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  levelHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  levelRight: { alignItems: 'flex-end', flexShrink: 1 },
  stats: { flexDirection: 'row' },
  stat: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 2 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  danger: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, minHeight: 52, borderWidth: 1, borderRadius: radius.md },
});
