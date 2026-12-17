import { useLocalSearchParams, useRouter } from 'expo-router';
import { Award, BadgeCheck, Cloud, CloudOff, Crown, FileLock2, LockKeyhole, LogIn, LogOut, PenLine, ShieldCheck, Target, Trash2, Trophy, UserRound, Users, UserX } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/art/Badge';
import { AuthField } from '@/components/auth/AuthField';
import { GoogleButton } from '@/components/auth/GoogleButton';
import { ReadingControls } from '@/components/learning/ReadingSheet';
import { MascotHead } from '@/components/mascot/Mascot';
import { HolidayGarland } from '@/components/natal/HolidayGarland';
import { Avatar } from '@/components/ui/Avatar';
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
import { formatPublicId } from '@/domain/identity';
import { ageGroups } from '@/domain/profile';
import { teachingFor } from '@/domain/teaching';
import { useStats } from '@/hooks/useTrack';
import { isHolidaySeason } from '@/lib/season';
import { auth } from '@/services/auth';
import { paidPlansOpen } from '@/services/config';
import { friends } from '@/services/friends';
import { flush } from '@/services/sync';
import { useLibrary } from '@/store/library';
import { type TermLanguage, type ThemePreference, usePreferences } from '@/store/preferences';
import { useProfile } from '@/store/profile';
import { useProgress } from '@/store/progress';
import { isRemoteAccount, useSession } from '@/store/session';
import { type SyncStatus, useSync } from '@/store/sync';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const actions = (n: number) => (n === 1 ? '1 ação' : `${n} ações`);

/** O que dizer sobre a sincronização com a conta. */
function syncInfo(pending: number, status: SyncStatus, lastSyncAt: string | null) {
  if (status === 'syncing') return { ok: true, title: 'Salvando seu progresso…', subtitle: 'Enviando para a sua conta.' };
  if (pending === 0) {
    const when = lastSyncAt ? new Date(lastSyncAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : null;
    return {
      ok: true,
      title: 'Tudo salvo na sua conta',
      subtitle: when ? `Última sincronização às ${when}.` : 'Cada ação vai para a sua conta assim que acontece.',
    };
  }
  if (status === 'offline') {
    return { ok: false, title: `${actions(pending)} esperando conexão`, subtitle: 'Tudo é enviado quando a internet voltar. Toque para tentar agora.' };
  }
  if (status === 'error') {
    return { ok: false, title: `${actions(pending)} para salvar`, subtitle: 'O servidor não respondeu. Toque para tentar de novo.' };
  }
  return { ok: true, title: `${actions(pending)} para salvar`, subtitle: 'Salvando em instantes…' };
}

export default function ProfileScreen() {
  const router = useRouter();
  const { c, tone } = useTheme();
  const profile = useProfile();
  const prefs = usePreferences();
  const unlocked = useProgress((s) => s.achievements);
  const stats = useStats();
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  /** Ações ainda sem salvar na conta ao tentar sair (sem conexão). null: ainda não perguntou. */
  const [unsaved, setUnsaved] = useState<number | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const session = useSession((s) => s.session);
  const remote = isRemoteAccount(session);
  /** Conta criada com Google (sem senha): confirma a exclusão entrando com o Google de novo. */
  const googleOnly = remote && session.password === false;
  const pending = useSync((s) => s.pending.length);
  const syncStatus = useSync((s) => s.status);
  const lastSyncAt = useSync((s) => s.lastSyncAt);
  const sync = syncInfo(pending, syncStatus, lastSyncAt);
  const kids = profile.ageGroup === 'kids';
  const age = ageGroups.find((g) => g.id === profile.ageGroup);
  const unlockedCount = Object.keys(unlocked).length;
  /** Pedidos de amizade esperando resposta (só com conta online, com CPF). */
  const [incoming, setIncoming] = useState(0);
  useEffect(() => {
    if (!remote || kids || profile.documentRequired) return;
    let alive = true;
    void friends.list().then((result) => {
      if (alive && result.ok) setIncoming(result.data.incoming.length);
    });
    return () => {
      alive = false;
    };
  }, [remote, kids, profile.documentRequired]);

  const resetAll = () => {
    useProgress.getState().reset();
    useLibrary.getState().reset();
    setConfirmReset(false);
    useProfile.getState().reset();
    // Recomeçar de verdade: volta para a tela de entrada.
    useSession.getState().signOut();
  };

  const askSignOut = () => {
    setUnsaved(null);
    setConfirmSignOut(true);
  };

  const signOut = async () => {
    setSigningOut(true);
    // Na segunda vez (já avisado do que não foi salvo), sai mesmo assim.
    const result = await auth.signOut({ force: unsaved !== null });
    setSigningOut(false);
    if (result.ok) setConfirmSignOut(false);
    else setUnsaved(result.pending);
  };

  const askDelete = () => {
    setDeletePassword('');
    setDeleteError(null);
    setConfirmDelete(true);
  };

  // Vindo de Privacidade e dados → "Excluir a conta": abre a confirmação direto (uma vez por pedido).
  const { excluir } = useLocalSearchParams<{ excluir?: string }>();
  const [deleteRequest, setDeleteRequest] = useState<string | undefined>(undefined);
  if (excluir && remote && excluir !== deleteRequest) {
    setDeleteRequest(excluir);
    askDelete();
  }

  const deleteAccount = async () => {
    if (!deletePassword) {
      setDeleteError('Digite sua senha.');
      return;
    }
    setDeleting(true);
    const result = await auth.deleteAccount({ password: deletePassword });
    setDeleting(false);
    if (result.ok) setConfirmDelete(false);
    else setDeleteError(result.message);
  };

  const deleteWithGoogle = async (googleIdToken: string) => {
    setDeleting(true);
    const result = await auth.deleteAccount({ googleIdToken });
    setDeleting(false);
    if (result.ok) setConfirmDelete(false);
    else setDeleteError(result.message);
  };

  return (
    <Screen gap={space['3xl']} width="wide">
      {isHolidaySeason() ? <HolidayGarland charm="star" /> : null}
      <Columns
        main={
          <>
            {/* Identidade */}
            <View style={styles.identityBlock}>
              <View style={styles.identity}>
                <Pressable
                  onPress={() => router.push('/profile-edit')}
                  accessibilityRole="button"
                  accessibilityLabel={kids ? 'Editar perfil' : profile.avatar ? 'Trocar foto do perfil' : 'Adicionar foto do perfil'}
                  style={({ pressed }) => [pressed && styles.pressed]}
                  testID="profile-avatar-button">
                  <Avatar size={64} testID="profile-avatar" />
                </Pressable>
                <View style={styles.flex}>
                  <Text variant="title" accessibilityRole="header" numberOfLines={1}>
                    {profile.nickname || 'Seu perfil'}
                  </Text>
                  {profile.username && session?.kind === 'account' ? (
                    <Text variant="callout" color="textMuted" numberOfLines={1} testID="profile-username">
                      @{profile.username}
                    </Text>
                  ) : null}
                  <Text variant="caption" color="textSubtle">
                    {age ? `${age.label} · ` : ''}Plano Free
                  </Text>
                </View>
                <Button
                  label="Editar"
                  accessibilityLabel="Editar perfil"
                  variant="outline"
                  compact
                  block={false}
                  leadingIcon={PenLine}
                  onPress={() => router.push('/profile-edit')}
                  testID="profile-edit-open"
                  style={styles.editButton}
                />
              </View>
              {remote && !kids && profile.publicId ? (
                <Text variant="caption" color="textSubtle" selectable testID="profile-public-id">
                  Seu ID: {formatPublicId(profile.publicId)}
                </Text>
              ) : null}
              {profile.bio && !kids ? (
                <Text variant="body" testID="profile-bio">
                  {profile.bio}
                </Text>
              ) : null}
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
                    <Text variant="small" color="textMuted" numberOfLines={2} style={styles.statLabel}>
                      {s.l}
                    </Text>
                  </View>
                ))}
              </View>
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
                title="Meu portfólio"
                subtitle="Sua credencial Kivo para compartilhar com recrutadores e família"
                leading={
                  <IconTile bg={tone('logic').soft}>
                    <Award size={18} color={tone('logic').ink} />
                  </IconTile>
                }
                onPress={() => router.push('/portfolio')}
                testID="profile-portfolio"
              />
              <ListRow
                title="Meus certificados"
                subtitle="Credenciais de provas e Fundamentos, com código de verificação"
                leading={
                  <IconTile bg={tone('logic').soft}>
                    <BadgeCheck size={18} color={tone('logic').ink} />
                  </IconTile>
                }
                onPress={() => router.push('/certificates')}
                testID="profile-certificates"
              />
              {kids ? null : (
                <ListRow
                  title="Amigos"
                  subtitle={
                    incoming
                      ? `${incoming === 1 ? '1 pedido de amizade' : `${incoming} pedidos de amizade`} esperando você`
                      : 'Ache amigos pelo @usuário ou pelo ID'
                  }
                  leading={
                    <IconTile bg={tone('career').soft}>
                      <Users size={18} color={tone('career').ink} />
                    </IconTile>
                  }
                  onPress={() => router.push(incoming ? { pathname: '/friends', params: { tab: 'pedidos' } } : '/friends')}
                  testID="profile-friends"
                />
              )}
              {kids ? null : (
                <ListRow
                  title="Mutirão da comunidade"
                  subtitle="Estude junto com sua comunidade, turma ou amigos rumo a uma meta"
                  leading={
                    <IconTile bg={tone('career').soft}>
                      <Users size={18} color={tone('career').ink} />
                    </IconTile>
                  }
                  onPress={() => router.push('/community')}
                  testID="profile-community"
                />
              )}
              <ListRow
                title="Missões"
                subtitle="Diárias, semanais e da sua trilha"
                leading={
                  <IconTile bg={c.surfaceMuted}>
                    <Target size={18} color={c.text} />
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
              <ListRow
                title="Privacidade e dados"
                subtitle="O que guardamos, seus direitos, baixar ou apagar seus dados"
                leading={
                  <IconTile bg={tone('security').soft}>
                    <FileLock2 size={18} color={tone('security').ink} />
                  </IconTile>
                }
                onPress={() => router.push('/privacy')}
                testID="profile-privacy"
              />
            </ListGroup>
          </>
        }
        side={
          <>
            {/* Configurações */}
            {age ? (
              <Section eyebrow="Como você aprende">
                <ListGroup>
                  <ListRow title={teachingFor(profile.ageGroup).name} subtitle={teachingFor(profile.ageGroup).summary} subtitleLines={4} testID="profile-teaching" />
                </ListGroup>
              </Section>
            ) : null}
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
                <SwitchRow
                  title="Sons dos jogos"
                  subtitle="Um barulhinho ao passar de fase"
                  value={prefs.sounds}
                  onChange={(v) => prefs.set({ sounds: v })}
                  testID="pref-sounds"
                />
              </ListGroup>
            </Section>

            <Section eyebrow="Dados e conexão">
              <ListGroup>
                <SwitchRow
                  title="Modo baixo consumo"
                  subtitle="Economiza internet: a voz sai no aparelho, sem baixar áudio. Ótimo para dados limitados."
                  value={prefs.dataSaver}
                  onChange={(v) => prefs.set({ dataSaver: v })}
                  testID="pref-data-saver"
                />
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
                      onPress={() => router.push('/profile-edit')}
                      accessibilityHint="Abre Editar perfil"
                      title={session.name || 'Sua conta'}
                      subtitle={
                        remote
                          ? `${session.email} · progresso salvo na sua conta`
                          : `${session.email} · conta só neste aparelho (protótipo)`
                      }
                      leading={
                        <IconTile bg={c.surfaceMuted}>
                          <UserRound size={18} color={c.text} />
                        </IconTile>
                      }
                      testID="profile-account"
                    />
                    {remote ? (
                      <ListRow
                        title={sync.title}
                        subtitle={sync.subtitle}
                        leading={
                          <IconTile bg={sync.ok ? c.successSoft : c.surfaceMuted}>
                            {sync.ok ? <Cloud size={18} color={c.success} /> : <CloudOff size={18} color={c.textMuted} />}
                          </IconTile>
                        }
                        onPress={() => void flush()}
                        testID="profile-sync"
                      />
                    ) : null}
                    <ListRow
                      title="Sair da conta"
                      subtitle={remote ? 'Seu progresso continua salvo na sua conta.' : 'Seu progresso continua salvo neste aparelho.'}
                      leading={
                        <IconTile bg={c.surfaceMuted}>
                          <LogOut size={18} color={c.textMuted} />
                        </IconTile>
                      }
                      onPress={askSignOut}
                      testID="profile-signout"
                    />
                    {remote ? (
                      <ListRow
                        title="Excluir conta"
                        subtitle="Apaga a conta e todo o progresso, para sempre."
                        leading={
                          <IconTile bg={c.dangerSoft}>
                            <UserX size={18} color={c.danger} />
                          </IconTile>
                        }
                        onPress={askDelete}
                        testID="profile-delete-account"
                      />
                    ) : null}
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
                      {paidPlansOpen() ? 'Comparar planos e gerenciar assinatura' : 'Ver detalhes do plano'}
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

            {/* Com conta da API, o progresso está no servidor: para apagar tudo, exclua a conta. */}
            {remote ? null : (
              <Pressable
                accessibilityRole="button"
                onPress={() => setConfirmReset(true)}
                style={({ pressed }) => [styles.danger, { borderColor: c.border, backgroundColor: pressed ? c.dangerSoft : 'transparent' }]}>
                <Trash2 size={18} color={c.danger} />
                <Text variant="bodyStrong" color="danger">
                  Apagar progresso e recomeçar
                </Text>
              </Pressable>
            )}
          </>
        }
      />

      <Sheet visible={confirmSignOut} onClose={() => setConfirmSignOut(false)} label="Confirmar sair da conta">
        <MascotHead size={56} face="curious" />
        <Text variant="title">Sair da conta?</Text>
        <Text variant="body" color="textMuted">
          {remote
            ? 'Seu progresso está salvo na sua conta e volta quando você entrar de novo. Deste aparelho, ele sai junto com você.'
            : 'Você volta para a tela de entrada. Seu progresso, suas conquistas e sua biblioteca continuam salvos neste aparelho.'}
        </Text>
        {unsaved !== null ? (
          <Text variant="body" color="danger" accessibilityRole="alert" testID="signout-unsaved">
            {`${actions(unsaved)} ainda sem salvar na sua conta, por falta de conexão. Se sair agora, ${unsaved === 1 ? 'ela se perde' : 'elas se perdem'}.`}
          </Text>
        ) : null}
        <Button
          label={unsaved !== null ? 'Sair mesmo assim' : 'Sair'}
          variant="secondary"
          leadingIcon={LogOut}
          loading={signingOut}
          onPress={signOut}
          testID="confirm-signout"
        />
        <Button label="Cancelar" variant="outline" onPress={() => setConfirmSignOut(false)} />
      </Sheet>

      <Sheet visible={confirmDelete} onClose={() => setConfirmDelete(false)} label="Confirmar excluir conta">
        <Text variant="title">Excluir sua conta?</Text>
        <Text variant="body" color="textMuted">
          Apaga a conta, o progresso, as conquistas e a biblioteca, no servidor e neste aparelho. Não dá para desfazer.
        </Text>
        {googleOnly ? (
          <>
            <Text variant="callout" color="textMuted">
              Sua conta entra com o Google. Para confirmar, entre com a mesma conta Google.
            </Text>
            {deleteError ? (
              <Text variant="small" color="danger" accessibilityRole="alert">
                {deleteError}
              </Text>
            ) : null}
            <GoogleButton
              label="Confirmar com o Google e excluir"
              onToken={deleteWithGoogle}
              onError={setDeleteError}
              disabled={deleting}
              testID="confirm-delete-google"
            />
          </>
        ) : (
          <>
            <AuthField
              label="Sua senha, para confirmar"
              icon={LockKeyhole}
              value={deletePassword}
              onChangeText={(v) => {
                setDeletePassword(v);
                setDeleteError(null);
              }}
              error={deleteError}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="current-password"
              textContentType="password"
              testID="delete-password"
            />
            <Button
              label="Excluir conta para sempre"
              variant="secondary"
              leadingIcon={Trash2}
              loading={deleting}
              onPress={deleteAccount}
              testID="confirm-delete-account"
            />
          </>
        )}
        <Button label="Cancelar" variant="outline" onPress={() => setConfirmDelete(false)} />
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
  pressed: { opacity: 0.75 },
  flex: { flex: 1 },
  identityBlock: { gap: space.lg },
  identity: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  editButton: { alignSelf: 'center' },
  level: { borderWidth: 1, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  levelHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  levelRight: { alignItems: 'flex-end', flexShrink: 1 },
  stats: { flexDirection: 'row' },
  statLabel: { textAlign: 'center' },
  stat: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 2 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  danger: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, minHeight: 52, borderWidth: 1, borderRadius: radius.md },
});
