/**
 * Endereço da API do Kivo Lab.
 *
 * Com `EXPO_PUBLIC_API_URL` definido (veja apps/mobile/.env.example), o app usa contas
 * reais e sincroniza o progresso. Sem ele — como no APK de prévia, que não tem servidor
 * no ar —, tudo continua só neste aparelho, como no protótipo.
 */
const clean = (url: string | null | undefined) => url?.trim().replace(/\/+$/, '') || null;

let baseUrl = clean(process.env.EXPO_PUBLIC_API_URL);

export const apiUrl = () => baseUrl;

export const apiEnabled = () => baseUrl !== null;

/** Só para testes. */
export function setApiUrl(url: string | null) {
  baseUrl = clean(url);
}
