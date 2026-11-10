/**
 * Tokens da sessão com a API.
 *
 * - Acesso (15 min): só na memória. Ao abrir o app, um novo é pedido com o de renovação.
 * - Renovação: no Expo SecureStore (Keychain no iOS, Keystore no Android). Na web — que é
 *   só prévia — o SecureStore não existe e ele fica no localStorage (ADR 0011).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export type TokenPair = { access_token: string; refresh_token: string; expires_in: number };

const KEY = 'kivo.refresh-token';
/** Renova um pouco antes de vencer, para o token não expirar no meio do caminho. */
const MARGIN_MS = 30_000;
const web = Platform.OS === 'web';

let access: { token: string; expiresAt: number } | null = null;

export const tokens = {
  /** Token de acesso ainda válido, ou null (aí é preciso renovar). */
  access(): string | null {
    return access && access.expiresAt - MARGIN_MS > Date.now() ? access.token : null;
  },

  forgetAccess() {
    access = null;
  },

  async save(pair: TokenPair) {
    access = { token: pair.access_token, expiresAt: Date.now() + pair.expires_in * 1000 };
    if (web) await AsyncStorage.setItem(KEY, pair.refresh_token);
    else await SecureStore.setItemAsync(KEY, pair.refresh_token);
  },

  async refreshToken(): Promise<string | null> {
    return web ? AsyncStorage.getItem(KEY) : SecureStore.getItemAsync(KEY);
  },

  async clear() {
    access = null;
    if (web) await AsyncStorage.removeItem(KEY);
    else await SecureStore.deleteItemAsync(KEY);
  },
};
