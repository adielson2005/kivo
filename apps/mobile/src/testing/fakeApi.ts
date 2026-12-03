/**
 * API falsa para os testes do app: responde como a API do Kivo Lab (services/api), em
 * memória e com as mesmas mensagens. Só o que o app usa: contas, tokens, perfil de estudo,
 * eventos, histórico e o catálogo publicado.
 * Os testes trocam `global.fetch` por `api.handle`.
 */
import { TERMS_VERSION } from '@/content/legal';
import { TERMS_REQUIRED } from '@/domain/auth';
import { cpfError, onlyDigits } from '@/domain/identity';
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
  /** ID público (9 números) e o CPF (aqui, os números mesmo; a API real guarda só a impressão). */
  publicId?: number;
  cpf?: string | null;
  /** Isenção do CPF (de fora) e pedido de isenção à espera da equipe. */
  documentExempt?: boolean;
  waiverPending?: boolean;
};

type Link = { low: string; high: string; requester: string; status: 'pending' | 'accepted'; at: string };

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
  const links: Link[] = [];
  const blocks: { blocker: string; blocked: string }[] = [];
  let nextPid = 500_000_000;
  const pidOf = (a: Account) => (a.publicId ??= ++nextPid);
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
    public_id: pidOf(a),
    document_required: a.ageGroup !== 'kids' && !a.cpf && !a.documentExempt,
    document_masked: a.cpf ? `•••.•••.•••-${a.cpf.slice(-2)}` : null,
    document_exempt: !!a.documentExempt,
    document_waiver_pending: !!a.waiverPending && !a.documentExempt && !a.cpf,
  });
  const byId = (id: string) => [...accounts.values()].find((a) => a.id === id);

  // ── CPF e amigos (como services/api: routers/friends.py e PUT /me/document) ──
  const pair = (a: string, b: string) => (a < b ? [a, b] : [b, a]);
  const linkOf = (a: string, b: string) => {
    const [low, high] = pair(a, b);
    return links.find((l) => l.low === low && l.high === high);
  };
  const isBlocked = (a: string, b: string) =>
    blocks.some((x) => (x.blocker === a && x.blocked === b) || (x.blocker === b && x.blocked === a));
  const listed = (viewer: Account, other: Account) => other.ageGroup !== 'kids' && !!other.cpf && !isBlocked(viewer.id, other.id);
  const relation = (viewer: Account, other: Account) => {
    if (viewer.id === other.id) return 'self';
    const l = linkOf(viewer.id, other.id);
    if (!l) return 'none';
    if (l.status === 'accepted') return 'friend';
    return l.requester === viewer.id ? 'outgoing' : 'incoming';
  };
  const person = (viewer: Account, other: Account) => ({
    public_id: pidOf(other),
    name: other.name,
    username: other.username ?? null,
    avatar_url: other.avatarVersion ? `/api/v1/avatars/${other.avatarVersion}` : null,
    relation: relation(viewer, other),
  });
  const byPid = (pid: number) => [...accounts.values()].find((a) => pidOf(a) === pid);
  const NOT_FOUND = 'Não encontramos essa pessoa. Confira o @usuário ou o ID.';

  function friendsRoute(
    me: Account,
    method: string,
    path: string,
    params: URLSearchParams,
    body: Record<string, unknown>,
  ): Response | null {
    if (method === 'PUT' && path === '/api/v1/me/document') {
      if (me.ageGroup === 'kids') return detail(403, 'Contas de crianças não precisam de CPF.');
      if (me.cpf) return detail(409, 'O CPF desta conta já foi confirmado. Para trocar, fale com o suporte.');
      const cpf = onlyDigits(String(body.cpf ?? ''));
      const error = cpfError(cpf);
      if (error) return detail(422, 'Confira os campos.', { cpf: error });
      if ([...accounts.values()].some((a) => a.cpf === cpf)) {
        const message =
          'Este CPF já está em outra conta do Kivo Lab. Cada pessoa pode ter só uma conta. Se a outra conta não é sua, fale com o suporte.';
        return respond(409, { detail: { code: 'document_taken', message, errors: { cpf: message } } });
      }
      me.cpf = cpf;
      return respond(200, userOut(me));
    }
    if (method === 'POST' && path === '/api/v1/me/document/waiver') {
      if (me.ageGroup === 'kids') return detail(403, 'Contas de crianças não precisam de CPF.');
      if (me.cpf || me.documentExempt) return detail(409, 'Esta conta não precisa de CPF, então não há o que isentar.');
      me.waiverPending = true;
      return respond(200, userOut(me));
    }
    const social = path.startsWith('/api/v1/friends') || path.startsWith('/api/v1/users/') || path === '/api/v1/me/blocks';
    if (!social) return null;
    const blockMatch = /^\/api\/v1\/users\/(\d+)\/block$/.exec(path);
    if (blockMatch) {
      const other = byPid(Number(blockMatch[1]));
      if (!other) return detail(404, NOT_FOUND);
      if (method === 'POST') {
        const l = linkOf(me.id, other.id);
        if (l) links.splice(links.indexOf(l), 1);
        blocks.push({ blocker: me.id, blocked: other.id });
      } else {
        const i = blocks.findIndex((b) => b.blocker === me.id && b.blocked === other.id);
        if (i >= 0) blocks.splice(i, 1);
      }
      return respond(204);
    }
    if (path === '/api/v1/me/blocks') {
      return respond(
        200,
        blocks
          .filter((b) => b.blocker === me.id)
          .map((b) => {
            const other = byId(b.blocked)!;
            return { public_id: pidOf(other), name: other.name, username: other.username ?? null, since: NOW };
          }),
      );
    }
    if (me.ageGroup === 'kids')
      return respond(403, {
        detail: { code: 'kids_no_friends', message: 'Contas de crianças não usam amigos (é para a segurança delas).' },
      });
    if (!me.cpf) return respond(403, { detail: { code: 'document_required', message: 'Confirme seu CPF para usar amigos.' } });

    if (method === 'GET' && path === '/api/v1/users/search') {
      const q = (params.get('q') ?? '').trim();
      const digits = onlyDigits(q);
      const others = [...accounts.values()].filter((a) => a.id !== me.id && listed(me, a));
      const found =
        digits.length === 9 && /^[\d\s.\-#]+$/.test(q)
          ? others.filter((a) => pidOf(a) === Number(digits))
          : q.replace(/^@+/, '').length >= 3
            ? others.filter((a) => a.username?.startsWith(q.replace(/^@+/, '').toLowerCase()))
            : [];
      return respond(
        200,
        found.map((a) => person(me, a)),
      );
    }
    if (method === 'GET' && path === '/api/v1/friends') {
      const out = { friends: [] as object[], incoming: [] as object[], outgoing: [] as object[] };
      for (const l of links.filter((x) => x.low === me.id || x.high === me.id)) {
        const other = byId(l.low === me.id ? l.high : l.low)!;
        const rel = relation(me, other);
        if (rel === 'friend') out.friends.push({ ...person(me, other), since: l.at });
        else if (rel === 'incoming') out.incoming.push({ ...person(me, other), at: l.at });
        else out.outgoing.push({ ...person(me, other), at: l.at });
      }
      return respond(200, out);
    }
    const target = (pid: unknown) => {
      const other = byPid(Number(pid));
      if (!other) return null;
      return other.id === me.id || listed(me, other) ? other : null;
    };
    if (method === 'POST' && path === '/api/v1/friends/requests') {
      const other = target(body.public_id);
      if (!other) return detail(404, NOT_FOUND);
      if (other.id === me.id) return detail(422, 'Esse é o seu próprio ID.');
      const l = linkOf(me.id, other.id);
      if (l?.status === 'accepted') return detail(409, 'Vocês já são amigos.');
      if (l && l.requester === me.id) return detail(409, 'Você já mandou um pedido.');
      if (l) l.status = 'accepted';
      else {
        const [low, high] = pair(me.id, other.id);
        links.push({ low, high, requester: me.id, status: 'pending', at: NOW });
      }
      return respond(200, person(me, other));
    }
    const accept = /^\/api\/v1\/friends\/requests\/(\d+)\/accept$/.exec(path);
    if (method === 'POST' && accept) {
      const other = target(accept[1]);
      const l = other && linkOf(me.id, other.id);
      if (!other || !l || l.status !== 'pending' || l.requester === me.id) return detail(404, 'Pedido não encontrado.');
      l.status = 'accepted';
      return respond(200, person(me, other));
    }
    const drop = /^\/api\/v1\/friends\/(requests\/)?(\d+)$/.exec(path);
    if (method === 'DELETE' && drop) {
      const other = target(drop[2]);
      const l = other && linkOf(me.id, other.id);
      const want = drop[1] ? 'pending' : 'accepted';
      if (!other || !l || l.status !== want) return detail(404, drop[1] ? 'Pedido não encontrado.' : 'Vocês não são amigos.');
      links.splice(links.indexOf(l), 1);
      return respond(204);
    }
    const profile = /^\/api\/v1\/users\/(\d+)$/.exec(path);
    if (method === 'GET' && profile) {
      const other = target(profile[1]);
      if (!other) return detail(404, NOT_FOUND);
      const friendsOf = (a: Account) =>
        links.filter((l) => l.status === 'accepted' && (l.low === a.id || l.high === a.id)).map((l) => (l.low === a.id ? l.high : l.low));
      const theirs = friendsOf(other);
      const mine = new Set(friendsOf(me));
      const l = linkOf(me.id, other.id);
      return respond(200, {
        ...person(me, other),
        bio: other.bio ?? null,
        friends: theirs.length,
        mutual: other.id === me.id ? 0 : theirs.filter((x) => mine.has(x)).length,
        friends_since: l?.status === 'accepted' ? l.at : null,
      });
    }
    return null;
  }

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
    const social = friendsRoute(account, method, pathname, searchParams, body);
    if (social) return social;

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
        publicId: 100_000_000 + accounts.size + 1,
        ...account,
      });
      for (const e of history) events.push({ ...e, userId: account.id });
    },
    links,
    blocks,
    /** Derruba todas as sessões (ex.: reuso detectado em outro aparelho). */
    revokeSessions() {
      access.clear();
      for (const token of refresh.values()) token.used = true;
    },
  };
}

export type FakeApi = ReturnType<typeof createFakeApi>;
