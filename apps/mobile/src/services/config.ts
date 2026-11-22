/**
 * Endereço da API do Kivo Lab.
 *
 * Com `EXPO_PUBLIC_API_URL` definido (veja apps/mobile/.env.example), o app usa contas
 * reais e sincroniza o progresso. Sem ele — como no APK de prévia, que não tem servidor
 * no ar —, tudo continua só neste aparelho, como no protótipo.
 *
 * `EXPO_PUBLIC_API_URL=same-origin` (só no site): a API está no mesmo domínio do app, em
 * /api — como na Vercel (Services). As chamadas viram "/api/v1/…", sem endereço fixo no
 * build e sem CORS.
 */
import { Platform } from 'react-native';

export const SAME_ORIGIN = 'same-origin';

const clean = (url: string | null | undefined) => url?.trim().replace(/\/+$/, '') || null;

/** null: sem API. '': mesmo domínio do site. Senão, o endereço completo. */
function resolve(raw: string | null | undefined): string | null {
  if (raw?.trim() === SAME_ORIGIN) return Platform.OS === 'web' ? '' : null;
  return clean(raw);
}

let baseUrl = resolve(process.env.EXPO_PUBLIC_API_URL);

export const apiUrl = () => baseUrl;

export const apiEnabled = () => baseUrl !== null;

/**
 * Entrar com Google: o ID do cliente OAuth "Web" do Google Cloud (público; o mesmo da API em
 * KIVO_GOOGLE_CLIENT_IDS). No Android o token também é pedido para esse cliente.
 */
let googleClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || null;

export const googleWebClientId = () => googleClientId;

/** O botão do Google só aparece com a API e o ID do cliente configurados. */
export const googleSignInEnabled = () => baseUrl !== null && googleClientId !== null;

/**
 * Planos pagos à venda? Fechados por enquanto: a tela de planos mostra só o Free e o app não
 * abre o checkout do Mercado Pago. Para abrir, defina EXPO_PUBLIC_PAID_PLANS=on no build.
 */
let paidPlans = process.env.EXPO_PUBLIC_PAID_PLANS?.trim() === 'on';

export const paidPlansOpen = () => paidPlans;

/** Só para testes. */
export function setPaidPlansOpen(open: boolean) {
  paidPlans = open;
}

/** Só para testes. */
export function setGoogleWebClientId(id: string | null) {
  googleClientId = id;
}

/** Só para testes. */
export function setApiUrl(url: string | null) {
  baseUrl = resolve(url);
}
