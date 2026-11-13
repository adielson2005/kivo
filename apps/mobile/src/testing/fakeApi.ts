/**
 * API falsa para os testes do app: responde como a API do Kivo Lab (services/api), em
 * memória e com as mesmas mensagens. Só o que o app usa: contas, tokens, perfil de estudo,
 * eventos, histórico e o catálogo publicado.
 * Os testes trocam `global.fetch` por `api.handle`.
 */
import type { ServerProfile } from '@/services/profile';
import type { ServerEvent } from '@/store/sync';

type Account = {
  id: string;
  name: string;
  email: string;
  password: string;
  ageGroup: string | null;
  profile: ServerProfile | null;
};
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
    created_at: '2026-11-01T00:00:00Z',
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
        const account: Account = {
          id: `u-${accounts.size + 1}`,
          name: body.name,
          email: body.email,
          password: body.password,
          ageGroup: body.age_group ?? null,
          profile: body.profile ?? null,
        };
        accounts.set(account.email, account);
        return respond(201, { user: userOut(account), tokens: issue(account.id) });
      }
      case 'POST /api/v1/auth/login': {
        const account = accounts.get(body.email);
        if (!account || account.password !== body.password) return detail(401, 'E-mail ou senha incorretos.');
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
      case 'POST /api/v1/auth/logout': {
        const token = refresh.get(body.refresh_token);
        if (token) token.used = true;
        return respond(204);
      }
    }

    if (!userId || !byId(userId)) return detail(401, 'Faça login para continuar.');
    const account = byId(userId)!;

    switch (`${method} ${pathname}`) {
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
        const { age_group: ageGroup, ...profile } = body as ServerProfile & { age_group: string | null };
        account.ageGroup = ageGroup ?? null;
        account.profile = profile;
        return respond(200, userOut(account));
      }
      case 'PATCH /api/v1/me':
        account.ageGroup = body.age_group ?? null;
        return respond(200, userOut(account));
      case 'DELETE /api/v1/me':
        if (body.password !== account.password) return detail(403, 'Senha incorreta.');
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
    /** O que o painel publicou (cada publicação muda a versão). */
    publish(version: string, items: Published[], withdrawn: Catalog['withdrawn'] = []) {
      catalog = { version, items, withdrawn };
    },
    /** Conta já existente no servidor, com eventos de outro aparelho. */
    seed(
      account: Omit<Account, 'ageGroup' | 'profile'> & Partial<Pick<Account, 'ageGroup' | 'profile'>>,
      history: ServerEvent[] = [],
    ) {
      accounts.set(account.email, { ageGroup: null, profile: null, ...account });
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
