/**
 * "Continuar com o Google" no Android (e iOS): abre o seletor de contas do sistema
 * (Credential Manager, via react-native-nitro-google-signin) e devolve o token de
 * identidade, que a API confere com o Google. Na web, ver GoogleButton.web.tsx.
 *
 * A aparência fica em GoogleButtonFace (a mesma da web).
 */
import { Pressable } from 'react-native';
import {
  GoogleOneTapSignIn,
  isErrorWithCode,
  isNoSavedCredentialFoundResponse,
  isSuccessResponse,
  statusCodes,
} from 'react-native-nitro-google-signin';
import { useState } from 'react';

import { isHovered } from '@/lib/interaction';
import { googleWebClientId } from '@/services/config';

import { GoogleButtonFace } from './GoogleButtonFace';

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
  const [busy, setBusy] = useState(false);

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
      onPress={press}>
      {(s) => <GoogleButtonFace label={label} busy={busy} disabled={disabled} pressed={s.pressed} hovered={isHovered(s)} />}
    </Pressable>
  );
}

