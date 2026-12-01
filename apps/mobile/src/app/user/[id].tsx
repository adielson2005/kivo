import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ban, Check, UserMinus, UserPlus, X } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { handleOf, PersonAvatar } from '@/components/social/People';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { haptic } from '@/lib/haptics';
import { friends, type PersonProfile } from '@/services/friends';
import { useToasts } from '@/store/toasts';
import { space } from '@/theme/tokens';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Perfil de outra pessoa: foto, nome, @, ID, "sobre você", amigos em comum e as ações. */
export default function UserScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const publicId = Number(id);
  const [person, setPerson] = useState<PersonProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<'unfriend' | 'block' | null>(null);

  const apply = useCallback((result: Awaited<ReturnType<typeof friends.profile>>) => {
    if (result.ok) setPerson(result.data);
    else setError(result.message);
  }, []);
  const load = useCallback(() => friends.profile(publicId).then(apply), [publicId, apply]);

  useEffect(() => {
    void friends.profile(publicId).then(apply);
  }, [publicId, apply]);

  const run = async (action: 'request' | 'accept' | 'drop' | 'unfriend' | 'block') => {
    setBusy(true);
    const result = await friends[action](publicId);
    setBusy(false);
    setConfirm(null);
    if (!result.ok) {
      haptic.error();
      useToasts.getState().push({ kind: 'info', title: result.message });
      return;
    }
    haptic.success();
    if (action === 'block') {
      useToasts.getState().push({ kind: 'info', title: `${person?.name ?? 'A pessoa'} foi bloqueado(a)` });
      if (router.canGoBack()) router.back();
      else router.replace('/friends');
      return;
    }
    void load();
  };

  const back = <TopBar title="Perfil" fallbackHref="/friends" />;
  if (!person) {
    return (
      <Screen topBar={back} testID="user-screen">
        <Text variant="body" color="textMuted" testID="user-status">
          {error ?? 'Carregando…'}
        </Text>
      </Screen>
    );
  }

  const self = person.relation === 'self';
  return (
    <Screen topBar={back} gap={space['2xl']} testID="user-screen">
      <View style={styles.head}>
        <PersonAvatar person={person} size={96} />
        <View style={styles.flex}>
          <Text variant="title" accessibilityRole="header" testID="user-name">
            {person.name}
          </Text>
          <Text variant="callout" color="textMuted" selectable>
            {handleOf(person)}
          </Text>
          <Text variant="small" color="textSubtle" testID="user-counts">
            {plural(person.friends, 'amigo', 'amigos')}
            {!self && person.mutual ? ` · ${plural(person.mutual, 'em comum', 'em comum')}` : ''}
          </Text>
        </View>
      </View>

      {person.bio ? <Text variant="body">{person.bio}</Text> : null}

      {self ? (
        <Text variant="small" color="textMuted">
          Este é o seu perfil, como os outros veem.
        </Text>
      ) : (
        <View style={styles.actions}>
          {person.relation === 'none' ? (
            <Button label="Adicionar amigo" leadingIcon={UserPlus} loading={busy} onPress={() => run('request')} testID="user-add" />
          ) : null}
          {person.relation === 'outgoing' ? (
            <>
              <Text variant="callout" color="textMuted">
                Pedido enviado. Esperando {person.name} responder.
              </Text>
              <Button label="Cancelar pedido" variant="outline" loading={busy} onPress={() => run('drop')} testID="user-cancel" />
            </>
          ) : null}
          {person.relation === 'incoming' ? (
            <>
              <Text variant="callout" color="textMuted">
                {person.name} quer ser seu amigo.
              </Text>
              <Button label="Aceitar pedido" leadingIcon={Check} loading={busy} onPress={() => run('accept')} testID="user-accept" />
              <Button label="Recusar" variant="outline" leadingIcon={X} disabled={busy} onPress={() => run('drop')} testID="user-decline" />
            </>
          ) : null}
          {person.relation === 'friend' ? (
            <>
              <Text variant="callout" color="success" testID="user-friends-since">
                Amigos{person.friends_since ? ` desde ${new Date(person.friends_since).toLocaleDateString('pt-BR')}` : ''}
              </Text>
              <Button
                label="Desfazer amizade"
                variant="outline"
                leadingIcon={UserMinus}
                onPress={() => setConfirm('unfriend')}
                testID="user-unfriend"
              />
            </>
          ) : null}
          <Button label="Bloquear" variant="quiet" leadingIcon={Ban} onPress={() => setConfirm('block')} testID="user-block" />
        </View>
      )}

      <Sheet
        visible={confirm !== null}
        onClose={() => setConfirm(null)}
        label={confirm === 'block' ? 'Confirmar bloquear' : 'Confirmar desfazer amizade'}>
        <Text variant="title">{confirm === 'block' ? `Bloquear ${person.name}?` : `Desfazer a amizade com ${person.name}?`}</Text>
        <Text variant="body" color="textMuted">
          {confirm === 'block'
            ? 'Vocês deixam de ser amigos, os pedidos somem e um não acha mais o outro. A pessoa não é avisada. Dá para desbloquear depois em Amigos.'
            : 'A pessoa sai da sua lista de amigos e não é avisada. Dá para mandar outro pedido depois.'}
        </Text>
        <Button
          label={confirm === 'block' ? 'Bloquear' : 'Desfazer amizade'}
          variant="secondary"
          loading={busy}
          onPress={() => run(confirm === 'block' ? 'block' : 'unfriend')}
          testID="user-confirm"
        />
        <Button label="Cancelar" variant="outline" onPress={() => setConfirm(null)} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', gap: space.lg, alignItems: 'center' },
  flex: { flex: 1, gap: 2 },
  actions: { gap: space.md },
});
