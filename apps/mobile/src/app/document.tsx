import { Globe, IdCard, LockKeyhole, LogOut, MailCheck, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AuthField } from '@/components/auth/AuthField';
import { MascotHead } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { cpfError, formatCpf } from '@/domain/identity';
import { haptic } from '@/lib/haptics';
import { auth } from '@/services/auth';
import { identity } from '@/services/friends';
import { useProfile } from '@/store/profile';
import { useToasts } from '@/store/toasts';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Depois de criar a conta: confirmar o CPF (adolescentes e adultos). Uma pessoa, uma conta.
 * O cadastro não pede CPF; esta tela aparece logo depois e só some quando o CPF entra.
 * O CPF vai uma vez para o servidor, que guarda só uma impressão dele (não dá para desfazer).
 */
export default function DocumentScreen() {
  const { c } = useTheme();
  const [cpf, setCpf] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const waiverPending = useProfile((s) => s.documentWaiverPending);

  const submit = async () => {
    if (saving) return;
    const problem = cpfError(cpf);
    if (problem) {
      setError(problem);
      haptic.error();
      return;
    }
    setSaving(true);
    setError(null);
    const result = await identity.saveDocument(cpf);
    setSaving(false);
    if (result.ok) {
      haptic.success();
      useToasts.getState().push({ kind: 'info', title: 'CPF confirmado' });
      return;
    }
    haptic.error();
    if (result.code === 'document_locked') setLocked(result.message);
    else setError(result.message);
  };

  const leave = async () => {
    setLeaving(true);
    await auth.signOut({ force: true });
    setLeaving(false);
  };

  const askWaiver = async () => {
    if (asking || waiverPending) return;
    setAsking(true);
    const result = await identity.requestWaiver();
    setAsking(false);
    if (result.ok) {
      haptic.success();
      useToasts.getState().push({ kind: 'info', title: 'Pedido enviado para a equipe' });
    } else {
      haptic.error();
      useToasts.getState().push({ kind: 'info', title: result.message ?? 'Não deu para enviar o pedido.' });
    }
  };

  return (
    <Screen
      gap={space['2xl']}
      footer={
        <>
          <Button label="Confirmar CPF" loading={saving} disabled={!!locked} onPress={submit} testID="document-submit" />
          {!waiverPending ? (
            <Button
              label="Moro fora e não tenho CPF"
              variant="quiet"
              leadingIcon={Globe}
              loading={asking}
              onPress={askWaiver}
              testID="document-waiver"
            />
          ) : null}
          <Button label="Sair da conta" variant="quiet" leadingIcon={LogOut} loading={leaving} onPress={leave} testID="document-signout" />
        </>
      }
      testID="document-screen">
      <View style={styles.head}>
        <MascotHead size={72} face="happy" />
        <Text variant="title" accessibilityRole="header">
          Confirme seu CPF
        </Text>
        <Text variant="body" color="textMuted">
          Para manter o Kivo Lab seguro, cada pessoa pode ter só uma conta. Falta só isso para continuar.
        </Text>
      </View>

      <AuthField
        label="CPF"
        icon={IdCard}
        value={cpf}
        onChangeText={(v) => {
          setCpf(formatCpf(v));
          setError(null);
        }}
        error={error}
        placeholder="000.000.000-00"
        keyboardType="number-pad"
        inputMode="numeric"
        autoComplete="off"
        maxLength={14}
        onSubmitEditing={submit}
        editable={!locked}
        testID="document-cpf"
      />

      {waiverPending ? (
        <View style={[styles.note, { backgroundColor: c.surfaceMuted }]} testID="document-waiver-pending">
          <MailCheck size={18} color={c.success} />
          <Text variant="callout" style={styles.flex}>
            Recebemos seu pedido. Nossa equipe vai avaliar e liberar sua conta sem CPF. Você pode confirmar um
            CPF a qualquer momento se tiver um.
          </Text>
        </View>
      ) : null}

      {locked ? (
        <View style={[styles.note, { backgroundColor: c.dangerSoft }]} accessibilityRole="alert" testID="document-locked">
          <LockKeyhole size={18} color={c.danger} />
          <Text variant="callout" style={styles.flex}>
            {locked}
          </Text>
        </View>
      ) : null}

      <View style={[styles.note, { backgroundColor: c.surfaceMuted }]}>
        <ShieldCheck size={18} color={c.success} />
        <Text variant="small" color="textMuted" style={styles.flex}>
          Não guardamos seu CPF. Guardamos só uma impressão dele, que não dá para transformar de volta no número, e os 2 últimos dígitos,
          para você reconhecer. Ele não aparece para ninguém. Ao excluir a conta, o CPF fica livre de novo.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.md, alignItems: 'flex-start' },
  note: { flexDirection: 'row', gap: space.md, padding: space.lg, borderRadius: radius.lg, alignItems: 'flex-start' },
  flex: { flex: 1 },
});
