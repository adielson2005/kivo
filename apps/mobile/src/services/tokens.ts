/**
 * Tokens da sessão com a API.
 *
 * - Acesso (15 min): só na memória. Ao abrir o app, um novo é pedido com o de renovação.
 * - Renovação, no celular: no Expo SecureStore (Keychain no iOS, Keystore no Android).
 * - Renovação, no site: num cookie HttpOnly que só a API lê (services/api, webcookie.py).
 *   Nenhum script da página enxerga o token — nem um injetado (XSS). O app só manda
 *   `X-Kivo-Client: web` e o corpo vazio. Quem ainda tinha o token no localStorage (versão
 *   antiga do site) manda ele uma última vez: a API troca por um cookie e ele sai daqui.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export type TokenPair = { access_token: string; refresh_token: string; expires_in: number };

const KEY = 'kivo.refresh-token';
/** Renova um pouco antes de vencer, para o token não expirar no meio do caminho. */
const MARGIN_MS = 30_000;
const isWeb = () => Platform.OS === 'web';

/** No site, o token de renovação está no cookie HttpOnly (o app não o vê). */
export const IN_COOKIE = 'cookie';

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
    if (isWeb()) await AsyncStorage.removeItem(KEY); // o de renovação ficou no cookie
    else await SecureStore.setItemAsync(KEY, pair.refresh_token);
  },

  /** O token de renovação, ou `IN_COOKIE` no site (a API lê o cookie). */
  async refreshToken(): Promise<string | null> {
    if (isWeb()) return (await AsyncStorage.getItem(KEY)) ?? IN_COOKIE;
    return SecureStore.getItemAsync(KEY);
  },

  async clear() {
    access = null;
    if (isWeb()) await AsyncStorage.removeItem(KEY);
    else await SecureStore.deleteItemAsync(KEY);
  },
};

/** Corpo de /auth/refresh e /auth/logout: vazio quando o token está no cookie. */
export const refreshBody = (token: string) => (token === IN_COOKIE ? {} : { refresh_token: token });
