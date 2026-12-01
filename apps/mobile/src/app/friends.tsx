import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ban, Check, Search, Share2, UserPlus, Users, X } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';

import { MascotHead } from '@/components/mascot/Mascot';
import { PersonRow } from '@/components/social/People';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Choice';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { TopBar } from '@/components/ui/TopBar';
import { formatPublicId, searchKind } from '@/domain/identity';
import { haptic } from '@/lib/haptics';
import { type Blocked, type FriendLists, friends, friendsBlockedReason, type Person, type Relation } from '@/services/friends';
import { useProfile } from '@/store/profile';
import { useSession } from '@/store/session';
import { useToasts } from '@/store/toasts';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Tab = 'friends' | 'requests' | 'find';
const TABS: Record<string, Tab> = { amigos: 'friends', pedidos: 'requests', encontrar: 'find' };

const toast = (title: string) => useToasts.getState().push({ kind: 'info', title });

/**
 * Amigos, como numa rede social: seu ID para compartilhar, a lista de amigos, os pedidos
 * (recebidos e enviados) e a busca por @usuário ou ID.
 */
export default function FriendsScreen() {
  const router = useRouter();
  const { c } = useTheme();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(TABS[params.tab ?? ''] ?? 'friends');
  const publicId = useProfile((s) => s.publicId);
  const username = useProfile((s) => s.username);
  // Lidos para o motivo abaixo acompanhar mudanças (conta, idade, CPF).
  useSession((s) => s.session);
  useProfile((s) => s.ageGroup);
  useProfile((s) => s.documentRequired);
  const blocked = friendsBlockedReason();

  const [lists, setLists] = useState<FriendLists | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Person[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchNote, setSearchNote] = useState<string | null>(null);
  const [blockedList, setBlockedList] = useState<Blocked[] | null>(null);

  const apply = useCallback((result: Awaited<ReturnType<typeof friends.list>>) => {
    if (result.ok) {
      setLists(result.data);
      setLoadError(null);
    } else setLoadError(result.message);
  }, []);
  const load = useCallback(() => friends.list().then(apply), [apply]);

  useEffect(() => {
    if (!blocked) void friends.list().then(apply);
  }, [blocked, apply]);

  /** Depois de uma ação: muda a relação nos resultados da busca e recarrega as listas. */
  const settle = (publicIdOf: number, relation: Relation | null) => {
    setResults((list) => (list ? list.map((p) => (p.public_id === publicIdOf && relation ? { ...p, relation } : p)) : list));
    void load();
  };

  const act = async (person: Person, kind: 'request' | 'accept' | 'drop' | 'unblock') => {
    setBusy(person.public_id);
    const result =
      kind === 'request'
        ? await friends.request(person.public_id)
        : kind === 'accept'
          ? await friends.accept(person.public_id)
          : kind === 'drop'
            ? await friends.drop(person.public_id)
            : await friends.unblock(person.public_id);
    setBusy(null);
    if (!result.ok) {
      haptic.error();
      toast(result.message);
      return;
    }
    haptic.success();
    if (kind === 'unblock') {
      setBlockedList((list) => list?.filter((b) => b.public_id !== person.public_id) ?? null);
      toast(`${person.name} foi desbloqueado(a)`);
      return;
    }
    const relation = 'data' in result ? (result.data as Person).relation : 'none';
    if (kind === 'request') toast(relation === 'friend' ? `Agora você e ${person.name} são amigos` : 'Pedido enviado');
    if (kind === 'accept') toast(`Agora você e ${person.name} são amigos`);
    settle(person.public_id, relation);
  };

  const search = async () => {
    const kind = searchKind(query);
    if (kind === 'short') {
      setSearchNote('Digite o ID (9 números) ou pelo menos 3 letras do @usuário.');
      setResults(null);
      return;
    }
    setSearching(true);
    setSearchNote(null);
    const result = await friends.search(query.trim());
    setSearching(false);
    if (!result.ok) {
      setSearchNote(result.message);
      return;
    }
    setResults(result.data);
    if (result.data.length === 0) setSearchNote('Ninguém encontrado. Confira o @usuário ou o ID.');
  };

  const showBlocked = async () => {
    const result = await friends.blocks();
    setBlockedList(result.ok ? result.data : []);
  };

  const share = async () => {
    const handle = username ? ` (@${username})` : '';
    try {
      await Share.share({ message: `Me adiciona no Kivo Lab! Meu ID: ${formatPublicId(publicId)}${handle}` });
    } catch {
      // Sem compartilhar neste aparelho: o ID continua na tela para copiar.
    }
  };

  const open = (person: Person) => router.push({ pathname: '/user/[id]', params: { id: String(person.public_id) } });

  const actionsFor = (person: Person) => {
    const loading = busy === person.public_id;
    switch (person.relation) {
      case 'friend':
        return (
          <Text variant="small" color="success" testID={`relation-${person.public_id}`}>
            Amigos
          </Text>
        );
      case 'incoming':
        return (
          <Button
            label="Aceitar"
            compact
            block={false}
            leadingIcon={Check}
            loading={loading}
            onPress={() => act(person, 'accept')}
            testID={`accept-${person.public_id}`}
          />
        );
      case 'outgoing':
        return (
          <Button
            label="Cancelar pedido"
            variant="outline"
            compact
            block={false}
            loading={loading}
            onPress={() => act(person, 'drop')}
            testID={`cancel-${person.public_id}`}
          />
        );
      default:
        return (
          <Button
            label="Adicionar"
            compact
            block={false}
            leadingIcon={UserPlus}
            loading={loading}
            onPress={() => act(person, 'request')}
            testID={`add-${person.public_id}`}
          />
        );
    }
  };

  if (blocked) {
    return (
      <Screen topBar={<TopBar title="Amigos" fallbackHref="/profile" />} gap={space.xl} testID="friends-screen">
        <View style={styles.empty}>
          <MascotHead size={64} face="curious" />
          <Text variant="body" color="textMuted" testID="friends-blocked">
            {blocked}
          </Text>
        </View>
      </Screen>
    );
  }

  const incoming = lists?.incoming ?? [];
  const outgoing = lists?.outgoing ?? [];
  const list = lists?.friends ?? [];

  return (
    <Screen topBar={<TopBar title="Amigos" fallbackHref="/profile" />} gap={space['2xl']} testID="friends-screen">
      {/* Seu ID */}
      <View style={[styles.idCard, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={styles.flex}>
          <Text variant="eyebrow" color="textMuted">
            Seu ID no Kivo Lab
          </Text>
          <Text variant="title" selectable testID="friends-my-id">
            {formatPublicId(publicId)}
          </Text>
          <Text variant="small" color="textMuted">
            {username ? `@${username} · ` : ''}Passe o ID ou o @ para seus amigos te acharem.
          </Text>
        </View>
        <Button label="Compartilhar" variant="outline" compact block={false} leadingIcon={Share2} onPress={share} />
      </View>

      <Segmented<Tab>
        label="Seções de amigos"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'friends', label: list.length ? `Amigos (${list.length})` : 'Amigos' },
          { value: 'requests', label: incoming.length ? `Pedidos (${incoming.length})` : 'Pedidos' },
          { value: 'find', label: 'Encontrar' },
        ]}
      />

      {loadError ? (
        <Text variant="small" color="danger" accessibilityRole="alert">
          {loadError}
        </Text>
      ) : null}

      {tab === 'friends' ? (
        <View testID="friends-list">
          {lists && list.length === 0 ? (
            <View style={styles.empty}>
              <Users size={28} color={c.textMuted} />
              <Text variant="body" color="textMuted">
                Você ainda não tem amigos aqui. Ache alguém pelo @usuário ou pelo ID.
              </Text>
              <Button label="Encontrar amigos" leadingIcon={Search} block={false} onPress={() => setTab('find')} />
            </View>
          ) : null}
          {list.map((p) => (
            <PersonRow key={p.public_id} person={p} onPress={() => open(p)} testID={`friend-${p.public_id}`} />
          ))}
          <View style={styles.blockedArea}>
            {blockedList === null ? (
              <Button
                label="Pessoas bloqueadas"
                variant="quiet"
                leadingIcon={Ban}
                block={false}
                onPress={showBlocked}
                testID="friends-show-blocked"
              />
            ) : (
              <Section eyebrow="Pessoas bloqueadas">
                {blockedList.length === 0 ? (
                  <Text variant="small" color="textMuted">
                    Ninguém bloqueado.
                  </Text>
                ) : (
                  blockedList.map((b) => (
                    <PersonRow
                      key={b.public_id}
                      person={{ ...b, avatar_url: null, relation: 'none' }}
                      actions={
                        <Button
                          label="Desbloquear"
                          variant="outline"
                          compact
                          block={false}
                          loading={busy === b.public_id}
                          onPress={() => act({ ...b, avatar_url: null, relation: 'none' }, 'unblock')}
                        />
                      }
                    />
                  ))
                )}
              </Section>
            )}
          </View>
        </View>
      ) : null}

      {tab === 'requests' ? (
        <View style={styles.sections} testID="friends-requests">
          <Section eyebrow={`Recebidos · ${incoming.length}`}>
            {incoming.length === 0 ? (
              <Text variant="small" color="textMuted">
                Nenhum pedido esperando você.
              </Text>
            ) : (
              incoming.map((p) => (
                <PersonRow
                  key={p.public_id}
                  person={p}
                  onPress={() => open(p)}
                  testID={`incoming-${p.public_id}`}
                  actions={
                    <>
                      <Button
                        label="Aceitar"
                        compact
                        block={false}
                        leadingIcon={Check}
                        loading={busy === p.public_id}
                        onPress={() => act(p, 'accept')}
                        testID={`accept-${p.public_id}`}
                      />
                      <Button
                        label="Recusar"
                        variant="quiet"
                        compact
                        block={false}
                        leadingIcon={X}
                        disabled={busy === p.public_id}
                        onPress={() => act(p, 'drop')}
                        testID={`decline-${p.public_id}`}
                      />
                    </>
                  }
                />
              ))
            )}
          </Section>
          <Section eyebrow={`Enviados · ${outgoing.length}`}>
            {outgoing.length === 0 ? (
              <Text variant="small" color="textMuted">
                Nenhum pedido enviado esperando resposta.
              </Text>
            ) : (
              outgoing.map((p) => (
                <PersonRow
                  key={p.public_id}
                  person={p}
                  onPress={() => open(p)}
                  testID={`outgoing-${p.public_id}`}
                  actions={actionsFor(p)}
                />
              ))
            )}
          </Section>
        </View>
      ) : null}

      {tab === 'find' ? (
        <View style={styles.sections} testID="friends-find">
          <TextField
            label="@usuário ou ID"
            value={query}
            onChangeText={(v) => {
              setQuery(v);
              setSearchNote(null);
            }}
            placeholder="ex.: @ana.dev ou 482 139 075"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={search}
            testID="friends-query"
          />
          <Button label="Buscar" leadingIcon={Search} loading={searching} onPress={search} testID="friends-search" />
          {searchNote ? (
            <Text variant="small" color="textMuted" testID="friends-search-note">
              {searchNote}
            </Text>
          ) : null}
          {results?.map((p) => (
            <PersonRow key={p.public_id} person={p} onPress={() => open(p)} actions={actionsFor(p)} testID={`result-${p.public_id}`} />
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  idCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexWrap: 'wrap',
  },
  flex: { flex: 1, minWidth: 180, gap: 2 },
  empty: { alignItems: 'flex-start', gap: space.md, paddingVertical: space.lg },
  sections: { gap: space.xl },
  blockedArea: { marginTop: space.xl },
});
