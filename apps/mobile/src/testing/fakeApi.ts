/**
 * API falsa para os testes do app: responde como a API do Kivo Lab (services/api), em
 * memória e com as mesmas mensagens. Só o que o app usa: contas, tokens, perfil de estudo,
 * eventos, histórico e o catálogo publicado.
 * Os testes trocam `global.fetch` por `api.handle`.
 */
import { TERMS_VERSION } from '@/content/legal';
import { TERMS_REQUIRED } from '@/domain/auth';
import type { ServerLibrary, ServerPreferences, ServerProfile } from '@/services/accountData';
import type { ServerEvent } from '@/store/sync';

type Account = {
  id: string;
  name: string;
  email: string;
  password: string;
  ageGroup: string | null;
  profile: ServerProfile | null;
  preferences: ServerPreferences | null;
  library: ServerLibrary | null;
  termsVersion: string | null;
  termsAcceptedAt: string | null;
  guardianConsentAt: string | null;
  /** Conta ligada ao Google (`sub`). Conta só do Google tem `password` vazio. */
  googleSub?: string;
  username?: string | null;
  bio?: string | null;
  /** Foto (data URL) e a versão dela. */
  avatar?: string | null;
  avatarVersion?: string | null;
};

const NOW = '2026-11-13T12:00:00Z';
type Published = { kind: string; ref: string; data: unknown };
type Catalog = { version: string; items: Published[]; withdrawn: { kind: string; ref: string }[] };
export type StoredEvent = ServerEvent & { userId: string };

const OK_TYPES = new Set(['lesson_completed', 'game_level_completed', 'quick_challenge', 'term_viewed', 'profession_viewed', 'answer']);

function respond(status: number, body?: unknown): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: async () => body ?? null,
  } as unknown as Response;
}

const detail = (status: number, message: string, errors?: Record<string, string>) =>
  respond(status, { detail: errors ? { message, errors } : { message } });

export function createFakeApi() {
  const accounts = new Map<string, Account>(); // por e-mail
  const events: StoredEvent[] = [];
  const access = new Map<string, string>(); // token de acesso → id da conta
  const refresh = new Map<string, { userId: string; used: boolean }>();
  const calls: { method: string; path: string; body: unknown }[] = [];
  let online = true;
  let billingEnabled = true;
  /** Captcha pedido pela API (quem parece suspeito): a chave do widget; null: sem captcha. */
  let captchaSiteKey: string | null = null;
  let seq = 0;
  let catalog: Catalog = { version: 'v0', items: [], withdrawn: [] };

  const issue = (userId: string) => {
    seq += 1;
    const pair = { access_token: `access-${seq}`, refresh_token: `refresh-${seq}-${'r'.repeat(32)}`, token_type: 'bearer', expires_in: 900 };
    access.set(pair.access_token, userId);
    refresh.set(pair.refresh_token, { userId, used: false });
    return pair;
  };
  const userOut = (a: Account) => ({
    id: a.id,
    name: a.name,
    email: a.email,
    role: 'student',
    age_group: a.ageGroup,
    profile: a.profile,
    onboarded: a.profile !== null,
    preferences: a.preferences,
    library: a.library,
    terms_version: a.termsVersion,
    terms_accepted_at: a.termsAcceptedAt,
    guardian_consent_at: a.guardianConsentAt,
    created_at: '2026-11-01T00:00:00Z',
    has_password: a.password !== '',
    google_linked: !!a.googleSub,
    username: a.username ?? null,
    bio: a.bio ?? null,
    avatar_version: a.avatarVersion ?? null,
  });
  const byId = (id: string) => [...accounts.values()].find((a) => a.id === id);

  async function handle(url: string, init: RequestInit = {}): Promise<Response> {
    if (!online) throw new TypeError('Network request failed');
    const { pathname, searchParams } = new URL(url);
    const method = init.method ?? 'GET';
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ method, path: pathname, body });
    const bearer = (init.headers as Record<string, string> | undefined)?.Authorization?.replace('Bearer ', '');
    const userId = bearer ? access.get(bearer) : undefined;

    switch (`${method} ${pathname}`) {
      case 'POST /api/v1/auth/signup': {
        if (accounts.has(body.email)) {
          return detail(409, 'Este e-mail já tem conta.', { email: 'Este e-mail já tem conta. Que tal entrar?' });
        }
        if (!body.accept_terms || body.terms_version !== TERMS_VERSION) {
          return detail(422, 'Confira os campos.', { terms: TERMS_REQUIRED });
        }
        if (body.age_group === 'kids' && !body.guardian_consent) {
          return detail(422, 'Confira os campos.', { guardian_consent: 'Para crianças de até 12 anos, um responsável precisa autorizar o cadastro.' });
        }
        const account: Account = {
          id: `u-${accounts.size + 1}`,
          name: body.name,
          email: body.email,
          password: body.password,
          ageGroup: body.age_group ?? null,
          profile: body.profile ?? null,
          preferences: body.preferences ?? null,
          library: body.library ?? null,
          termsVersion: TERMS_VERSION,
          termsAcceptedAt: NOW,
          guardianConsentAt: body.guardian_consent ? NOW : null,
        };
        accounts.set(account.email, account);
        return respond(201, { user: userOut(account), tokens: issue(account.id) });
      }
      case 'POST /api/v1/auth/login': {
        if (captchaSiteKey !== null && body.captcha_token !== 'captcha-ok') {
          const code = body.captcha_token ? 'captcha_invalid' : 'captcha_required';
          return respond(403, { detail: { code, message: 'Por segurança, confirme que você não é um robô.', site_key: captchaSiteKey } });
        }
        const account = accounts.get(body.email);
        if (!account || account.password !== body.password) return detail(401, 'E-mail ou senha incorretos.');
        return respond(200, { user: userOut(account), tokens: issue(account.id) });
      }
      case 'POST /api/v1/auth/google': {
        // Token falso dos testes: "google|<sub>|<email>|<nome>" (a API de verdade confere com o Google).
        const [kind, sub, email, name] = String(body.id_token).split('|');
        if (kind !== 'google' || !sub || !email) return detail(401, 'Não deu para confirmar sua conta Google. Tente de novo.');
        let account = [...accounts.values()].find((a) => a.googleSub === sub) ?? accounts.get(email);
        if (account && !account.googleSub) account.googleSub = sub;
        if (!account) {
          if (!body.accept_terms) {
            return respond(409, { detail: { code: 'signup_required', message: 'Falta pouco para criar sua conta.', email, name: name ?? '' } });
          }
          if (body.age_group === 'kids' && !body.guardian_consent) {
            return detail(422, 'Confira os campos.', { guardian_consent: 'Para crianças de até 12 anos, um responsável precisa autorizar o cadastro.' });
          }
          account = {
            id: `u-${accounts.size + 1}`,
            name: body.name,
            email,
            password: '',
            ageGroup: body.age_group ?? null,
            profile: body.profile ?? null,
            preferences: body.preferences ?? null,
            library: body.library ?? null,
            termsVersion: TERMS_VERSION,
            termsAcceptedAt: NOW,
            guardianConsentAt: body.guardian_consent ? NOW : null,
            googleSub: sub,
          };
          accounts.set(email, account);
        }
        return respond(200, { user: userOut(account), tokens: issue(account.id) });
      }
      case 'POST /api/v1/auth/refresh': {
        const token = refresh.get(body.refresh_token);
        if (!token || token.used || !byId(token.userId)) return detail(401, 'Sessão expirada. Entre de novo.');
        token.used = true;
        return respond(200, issue(token.userId));
      }
      case 'GET /api/v1/content/catalog': {
        // Aberto, como na API: o app manda a versão que já tem e só recebe o catálogo se mudou.
        const changed = searchParams.get('have') !== catalog.version;
        return respond(200, {
          version: catalog.version,
          changed,
          items: changed ? catalog.items.map((item) => ({ ...item, title: '', published_at: null })) : [],
          withdrawn: changed ? catalog.withdrawn : [],
        });
      }
      case 'GET /api/v1/meta':
        return respond(200, { api_version: '0.1.0', terms_version: TERMS_VERSION, speech_available: false });
      case 'GET /api/v1/billing/offers':
        // Como a API: preço do servidor. `billingEnabled` false = sem credenciais do Mercado Pago.
        return respond(200, {
          enabled: billingEnabled,
          family_max_members: 4,
          school_seat_monthly_cents: 490,
          offers: [
            { id: 'pro-mensal', plan: 'pro', plan_name: 'Pro', kind: 'subscription', months: 1, amount_cents: 1490, methods: ['card'], label: 'mensal' },
            { id: 'pro-anual', plan: 'pro', plan_name: 'Pro', kind: 'payment', months: 12, amount_cents: 14900, methods: ['pix', 'card', 'boleto'], label: 'anual' },
            { id: 'pro-pix-1m', plan: 'pro', plan_name: 'Pro', kind: 'payment', months: 1, amount_cents: 1490, methods: ['pix'], label: '1 mês no Pix' },
          ],
        });
      case 'POST /api/v1/auth/logout': {
        const token = refresh.get(body.refresh_token);
        if (token) token.used = true;
        return respond(204);
      }
    }

    if (!userId || !byId(userId)) return detail(401, 'Faça login para continuar.');
    const account = byId(userId)!;

    switch (`${method} ${pathname}`) {
      case 'GET /api/v1/me/plan':
        return respond(200, {
          plan: 'free', plan_name: 'Free', source: null, until: null, subscriptions: [], family: null, school: null, billing_enabled: billingEnabled,
        });
      case 'POST /api/v1/billing/checkout':
        if (!billingEnabled) return detail(503, 'Os planos pagos ainda não estão ativos. Nada foi cobrado.');
        if (account.ageGroup !== 'adults') return detail(403, 'Assinaturas são feitas por maiores de 18 anos.');
        return respond(200, { url: `https://mp.test/checkout/${body.offer_id}` });
      case 'POST /api/v1/progress/events': {
        const batch = body.events as ServerEvent[];
        const errors: Record<string, string> = {};
        batch.forEach((e, i) => {
          if (!OK_TYPES.has(e.type) || e.ref_id === 'invalido') errors[String(i)] = 'Evento inválido.';
        });
        if (Object.keys(errors).length) return detail(422, 'Alguns eventos estão incompletos.', errors);
        const results = batch.map((e) => {
          const duplicate = events.some((s) => s.userId === userId && s.id === e.id);
          if (!duplicate) events.push({ ...e, userId });
          return { id: e.id, status: duplicate ? 'duplicate' : 'accepted', xp: 0 };
        });
        return respond(200, { results, xp_awarded: 0, summary: null });
      }
      case 'GET /api/v1/progress/events': {
        const mine = events
          .filter((e) => e.userId === userId)
          .sort((a, b) => Date.parse(a.occurred_at) - Date.parse(b.occurred_at));
        const start = Number(searchParams.get('cursor') ?? 0);
        const limit = Number(searchParams.get('limit') ?? 500);
        const page = mine.slice(start, start + limit).map(({ userId: _owner, ...e }) => ({
          correct: null,
          mistakes: null,
          base_xp: null,
          total: null,
          xp: 0,
          ...e,
        }));
        const next = start + limit < mine.length ? String(start + limit) : null;
        return respond(200, { events: page, next_cursor: next });
      }
      case 'PUT /api/v1/me/profile': {
        const { age_group: ageGroup, guardian_consent: guardian, ...profile } = body as ServerProfile & {
          age_group: string | null;
          guardian_consent?: boolean;
        };
        if (ageGroup === 'kids' && !account.guardianConsentAt) {
          if (!guardian) return detail(422, 'Falta a autorização do responsável.', { guardian_consent: 'Responsável precisa autorizar.' });
          account.guardianConsentAt = NOW;
        }
        account.ageGroup = ageGroup ?? null;
        account.profile = profile;
        return respond(200, userOut(account));
      }
      case 'PUT /api/v1/me/preferences':
        account.preferences = body as ServerPreferences;
        return respond(204);
      case 'PUT /api/v1/me/library':
        account.library = body as ServerLibrary;
        return respond(204);
      case 'POST /api/v1/me/consent':
        if (body.terms_version !== TERMS_VERSION) return detail(409, 'Os termos mudaram. Leia a versão nova e aceite de novo.');
        account.termsVersion = TERMS_VERSION;
        account.termsAcceptedAt = NOW;
        return respond(200, userOut(account));
      case 'GET /api/v1/me/export':
        return respond(200, {
          formato: 'kivo-lab/meus-dados@1',
          conta: { id: account.id, name: account.name, email: account.email },
          preferencias: account.preferences,
          biblioteca: account.library,
          progresso: events.filter((e) => e.userId === account.id).map((e) => ({ id: e.id, tipo: e.type, item: e.ref_id })),
        });
      case 'PATCH /api/v1/me': {
        // Só muda o que veio (como a API). Nome de usuário único; criança não tem "sobre você".
        const errors: Record<string, string> = {};
        const ageGroup = 'age_group' in body ? (body.age_group ?? null) : account.ageGroup;
        const username = 'username' in body ? (body.username ?? null) : (account.username ?? null);
        if (username && [...accounts.values()].some((a) => a.id !== account.id && a.username === username)) {
          errors.username = 'Esse nome de usuário já está em uso. Escolha outro.';
        }
        if ('bio' in body && body.bio && ageGroup === 'kids') errors.bio = 'Contas de crianças não têm o “Sobre você”.';
        if (Object.keys(errors).length) return detail(422, 'Confira os campos.', errors);
        if (typeof body.name === 'string') account.name = body.name.trim();
        account.ageGroup = ageGroup;
        account.username = username;
        if ('bio' in body) account.bio = body.bio || null;
        return respond(200, userOut(account));
      }
      case 'PUT /api/v1/me/avatar': {
        if (account.ageGroup === 'kids') return detail(403, 'Contas de crianças usam o mascote como foto.');
        if (!String(body.image).startsWith('data:image/jpeg;base64,')) {
          return detail(422, 'Confira os campos.', { image: 'Não deu para ler a imagem. Escolha outra foto.' });
        }
        seq += 1;
        account.avatar = body.image;
        account.avatarVersion = `v${seq}`;
        return respond(200, { avatar_version: account.avatarVersion, image: account.avatar });
      }
      case 'GET /api/v1/me/avatar':
        if (!account.avatar) return detail(404, 'Sem foto.');
        return { status: 200, ok: true, blob: async () => ({ dataUrl: account.avatar }) } as unknown as Response;
      case 'DELETE /api/v1/me/avatar':
        account.avatar = null;
        account.avatarVersion = null;
        return respond(204);
      case 'DELETE /api/v1/me':
        if (account.password === '') {
          if (String(body.google_id_token ?? '').split('|')[1] !== account.googleSub) {
            return detail(403, 'Use a mesma conta Google desta conta.');
          }
        } else if (body.password !== account.password) return detail(403, 'Senha incorreta.');
        accounts.delete(account.email);
        for (let i = events.length - 1; i >= 0; i--) if (events[i].userId === account.id) events.splice(i, 1);
        return respond(204);
    }
    return detail(404, 'Rota não encontrada.');
  }

  return {
    handle: handle as unknown as typeof fetch,
    accounts,
    events,
    calls,
    setOnline(value: boolean) {
      online = value;
    },
    /** Com ou sem as credenciais do Mercado Pago no servidor. */
    setBilling(value: boolean) {
      billingEnabled = value;
    },
    /** A API passa a pedir captcha no login (token aceito: "captcha-ok"). null: não pede. */
    setCaptcha(siteKey: string | null) {
      captchaSiteKey = siteKey;
    },
    /** O que o painel publicou (cada publicação muda a versão). */
    publish(version: string, items: Published[], withdrawn: Catalog['withdrawn'] = []) {
      catalog = { version, items, withdrawn };
    },
    /** Conta já existente no servidor, com eventos de outro aparelho. */
    seed(
      account: Pick<Account, 'id' | 'name' | 'email' | 'password'> & Partial<Account>,
      history: ServerEvent[] = [],
    ) {
      accounts.set(account.email, {
        ageGroup: null,
        profile: null,
        preferences: null,
        library: null,
        termsVersion: TERMS_VERSION,
        termsAcceptedAt: NOW,
        guardianConsentAt: null,
        ...account,
      });
      for (const e of history) events.push({ ...e, userId: account.id });
    },
    /** Derruba todas as sessões (ex.: reuso detectado em outro aparelho). */
    revokeSessions() {
      access.clear();
      for (const token of refresh.values()) token.used = true;
    },
  };
}

export type FakeApi = ReturnType<typeof createFakeApi>;
