/**
 * "Continuar com o Google" no Android (e iOS): abre o seletor de contas do sistema
 * (Credential Manager, via react-native-nitro-google-signin) e devolve o token de
 * identidade, que a API confere com o Google. Na web, ver GoogleButton.web.tsx.
 *
 * O botão segue o padrão visual do Google: fundo claro (ou #131314 no escuro), o "G"
 * colorido e o texto oficial.
 */
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import {
  GoogleOneTapSignIn,
  isErrorWithCode,
  isNoSavedCredentialFoundResponse,
  isSuccessResponse,
  statusCodes,
} from 'react-native-nitro-google-signin';
import { useState } from 'react';

import { Text } from '@/components/ui/Text';
import { isHovered } from '@/lib/interaction';
import { googleWebClientId } from '@/services/config';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, size, space } from '@/theme/tokens';

import { GoogleMark } from './GoogleMark';

export type GoogleButtonProps = {
  /** Token de identidade do Google (vai para a API). */
  onToken: (idToken: string) => void;
  onError: (message: string) => void;
  disabled?: boolean;
  label?: string;
  testID?: string;
};

let configured = false;

/** Fluxo recomendado: conta já usada → criar conta → escolher explicitamente. null: cancelou. */
async function pickGoogleAccount(): Promise<string | null> {
  const webClientId = googleWebClientId();
  if (!webClientId) throw new Error('Entrar com Google não está configurado neste app.');
  if (!configured) {
    GoogleOneTapSignIn.configure({ webClientId });
    configured = true;
  }
  await GoogleOneTapSignIn.checkPlayServices(true);
  let response = await GoogleOneTapSignIn.signIn();
  if (isNoSavedCredentialFoundResponse(response)) response = await GoogleOneTapSignIn.createAccount();
  if (isNoSavedCredentialFoundResponse(response)) response = await GoogleOneTapSignIn.presentExplicitSignIn();
  return isSuccessResponse(response) ? response.data.idToken : null;
}

function messageFor(error: unknown): string | null {
  if (isErrorWithCode(error)) {
    if (error.code === statusCodes.SIGN_IN_CANCELLED) return null;
    if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) return 'Atualize o Google Play Services para entrar com Google.';
    if (error.code === statusCodes.DEVELOPER_ERROR) return 'Entrar com Google ainda não está configurado neste app.';
  }
  return 'Não deu para entrar com Google agora. Tente de novo.';
}

export function GoogleButton({ onToken, onError, disabled = false, label = 'Continuar com o Google', testID }: GoogleButtonProps) {
  const { scheme } = useTheme();
  const [busy, setBusy] = useState(false);
  const dark = scheme === 'dark';

  const press = async () => {
    if (busy || disabled) return;
    setBusy(true);
    try {
      const token = await pickGoogleAccount();
      if (token) onToken(token);
    } catch (error) {
      const message = messageFor(error);
      if (message) onError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={press}
      style={(s) => [
        styles.button,
        {
          backgroundColor: dark ? '#131314' : '#FFFFFF',
          borderColor: dark ? '#8E918F' : '#747775',
          opacity: disabled ? 0.5 : s.pressed || isHovered(s) ? 0.88 : 1,
        },
      ]}>
      {busy ? <ActivityIndicator color={dark ? '#E3E3E3' : '#1F1F1F'} /> : <GoogleMark />}
      <Text variant="bodyStrong" color={dark ? '#E3E3E3' : '#1F1F1F'}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: size.buttonHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
  },
});
