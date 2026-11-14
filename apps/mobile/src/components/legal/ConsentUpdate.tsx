import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { CheckRow, InlineLink } from '@/components/ui/CheckRow';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { TERMS_VERSION } from '@/content/legal';
import { authed, messageOf } from '@/services/api';
import type { ServerUser } from '@/services/accountData';
import { auth } from '@/services/auth';
import { useConsent } from '@/store/consent';
import { isRemoteAccount, useSession } from '@/store/session';
import { space } from '@/theme/tokens';

/**
 * Os Termos ou a Política mudaram depois que a pessoa aceitou: antes de continuar, ela lê
 * e aceita a versão nova (ou sai da conta). Só para contas da API — o aceite que vale é o
 * do servidor (POST /api/v1/me/consent).
 */
export function ConsentUpdate() {
  const router = useRouter();
  const remote = useSession((s) => isRemoteAccount(s.session));
  const accepted = useConsent((s) => s.termsVersion);
  const [checked, setChecked] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const outdated = remote && accepted !== null && accepted !== TERMS_VERSION;

  const accept = async () => {
    if (!checked) {
      setError('Marque a caixinha para continuar.');
      return;
    }
    setSending(true);
    setError(null);
    try {
      const user = await authed<ServerUser>('/api/v1/me/consent', { method: 'POST', body: { terms_version: TERMS_VERSION } });
      useConsent.getState().set({ termsVersion: user.terms_version ?? TERMS_VERSION, acceptedAt: user.terms_accepted_at ?? null });
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setSending(false);
    }
  };

  return (
    <Sheet
      visible={outdated}
      onClose={() => undefined}
      label="Termos e Política atualizados"
      footer={
        <View style={styles.actions}>
          <Button label="Continuar" loading={sending} onPress={accept} testID="consent-update-accept" />
          <Button label="Sair da conta" variant="outline" onPress={() => void auth.signOut({ force: true })} />
        </View>
      }>
      <Text variant="title">Atualizamos os Termos e a Política</Text>
      <Text variant="callout" color="textMuted">
        Para continuar usando sua conta, leia o que mudou e confirme.
      </Text>
      <CheckRow
        checked={checked}
        onChange={setChecked}
        accessibilityLabel="Li e aceito os Termos de Uso e a Política de Privacidade atualizados"
        error={error ?? undefined}
        testID="consent-update-check">
        {'Li e aceito os '}
        <InlineLink label="Termos de Uso" onPress={() => router.push('/legal/terms')} />
        {' e a '}
        <InlineLink label="Política de Privacidade" onPress={() => router.push('/legal/privacy')} />
        {' atualizados.'}
      </CheckRow>
    </Sheet>
  );
}

const styles = StyleSheet.create({ actions: { gap: space.sm } });
