import { type APIRequestContext, expect, type Page, test } from '@playwright/test';

/**
 * O fluxo que o painel existe para garantir: quem escreve não publica sozinho.
 * Contas de teste criadas antes (README / CI), todas com a senha E2E_PASSWORD:
 * editor@kivo.test (editor) e revisor@kivo.test (revisor técnico).
 */
const API = process.env.KIVO_API_URL ?? 'http://127.0.0.1:8000';
const PASSWORD = process.env.E2E_PASSWORD ?? 'painel-e2e-123';
const EDITOR = 'editor@kivo.test';
const REVIEWER = 'revisor@kivo.test';

async function fillLogin(page: Page, email: string) {
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar no painel' }).click();
}

async function signIn(page: Page, email: string) {
  await fillLogin(page, email);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Olá');
}

async function signOut(page: Page) {
  await page.getByRole('button', { name: 'Sair', exact: true }).click();
  await expect(page).toHaveURL(/\/entrar/);
}

/** Ao sair do campo Id, o modelo dos dados ganha o id: só depois disso os dados são preenchidos. */
async function fillId(page: Page, ref: string) {
  const id = page.getByLabel('Id', { exact: true });
  await id.fill(ref);
  await id.blur();
  await expect(page.getByLabel(/^Dados/)).toHaveValue(new RegExp(`"id": "${ref}"`));
}

/** Cria um rascunho pelo formulário e devolve o endereço da página do item. */
async function createDraft(page: Page, kind: string, ref: string, data: object) {
  await page.goto('/conteudo/novo');
  await page.getByLabel('Tipo').selectOption(kind);
  await fillId(page, ref);
  await page.getByLabel(/^Dados/).fill(JSON.stringify(data, null, 2));
  await page.getByRole('button', { name: 'Criar rascunho' }).click();
  await expect(page.getByText('Rascunho criado.')).toBeVisible();
  // O nome do item é o que está nos dados — o mesmo que o app mostra.
  const name = (data as { title?: string; name?: string }).title ?? (data as { name?: string }).name ?? '';
  await expect(page.getByRole('heading', { level: 1 })).toContainText(name);
  return new URL(page.url()).pathname;
}

async function publishedRefs(request: APIRequestContext, kind: string) {
  const response = await request.get(`${API}/api/v1/content`, { params: { kind } });
  expect(response.ok()).toBe(true);
  return ((await response.json()) as { ref: string }[]).map((item) => item.ref);
}

test('editor escreve, revisor aprova e só então o conteúdo é publicado', async ({ page, request }) => {
  const ref = `e2e-aula-${Date.now()}`;
  const title = 'Aula feita no teste';

  await signIn(page, EDITOR);
  await page.getByRole('link', { name: 'Conteúdo', exact: true }).click();
  await page.getByRole('link', { name: 'Novo conteúdo' }).click();
  await expect(page).toHaveURL(/\/conteudo\/novo/);
  await createDraft(page, 'lesson', ref, {
    id: ref,
    title,
    subtitle: 'Criada pelo Playwright',
    minutes: 3,
    level: 'Básico',
    kind: 'lesson',
    steps: [{ kind: 'summary', points: ['Um ponto'], whereToUse: 'Em qualquer lugar' }],
  });

  // Quem escreve não publica: o editor só consegue enviar para revisão.
  await expect(page.getByRole('button', { name: 'Aprovar e publicar' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Enviar para revisão' }).click();
  await expect(page.getByText('Enviado para revisão.')).toBeVisible();
  expect(await publishedRefs(request, 'lesson')).not.toContain(ref);
  await signOut(page);

  await signIn(page, REVIEWER);
  await page.getByRole('link', { name: 'Revisão', exact: true }).click();
  await page.getByRole('link', { name: new RegExp(ref) }).click();
  await page.getByRole('button', { name: 'Aprovar e publicar' }).click();
  await expect(page.getByText('Aprovado e publicado.')).toBeVisible();

  // O catálogo que o app baixa já traz a aula — e muda de versão a cada publicação.
  const catalog = (await (await request.get(`${API}/api/v1/content/catalog`)).json()) as {
    version: string;
    items: { kind: string; ref: string }[];
  };
  expect(catalog.items.some((item) => item.kind === 'lesson' && item.ref === ref)).toBe(true);
  const again = await request.get(`${API}/api/v1/content/catalog`, { params: { have: catalog.version } });
  expect(((await again.json()) as { changed: boolean }).changed).toBe(false);

  expect(await publishedRefs(request, 'lesson')).toContain(ref);
});

test('revisor devolve com um comentário, e quem editou vê o que mudar', async ({ page }) => {
  const ref = `e2e-termo-${Date.now()}`;

  await signIn(page, EDITOR);
  const itemPath = await createDraft(page, 'term', ref, {
    id: ref,
    name: 'Termo de teste',
    category: 'Programação',
    simple: 'Uma explicação simples.',
    technical: '',
    example: '',
    professions: [],
    related: [],
    translations: { en: '', es: '', fr: '', zh: { hanzi: '', pinyin: '' } },
  });
  await page.getByRole('button', { name: 'Enviar para revisão' }).click();
  await expect(page.getByText('Enviado para revisão.')).toBeVisible();
  await signOut(page);

  await signIn(page, REVIEWER);
  await page.goto(itemPath);
  // Sem comentário não devolve: quem editou precisa saber o que mudar.
  await page.getByRole('button', { name: 'Devolver para ajustes' }).click();
  await expect(page.getByText('Diga o que precisa mudar.')).toBeVisible();
  await page.getByLabel('O que precisa mudar?').fill('Faltou um exemplo do dia a dia.');
  await page.getByRole('button', { name: 'Devolver para ajustes' }).click();
  await expect(page.getByText('Devolvido para ajustes, com o seu comentário.')).toBeVisible();
  await signOut(page);

  await signIn(page, EDITOR);
  await page.goto(itemPath);
  await expect(page.getByText('Faltou um exemplo do dia a dia.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Enviar para revisão' })).toBeVisible();
});

test('dados fora do formato não viram rascunho: a API diz o que falta', async ({ page }) => {
  const ref = `e2e-invalida-${Date.now()}`;

  await signIn(page, EDITOR);
  await page.goto('/conteudo/novo');
  await fillId(page, ref);
  await page.getByLabel(/^Dados/).fill(JSON.stringify({ id: ref, title: 'Aula sem etapas', steps: [] }));
  await page.getByRole('button', { name: 'Criar rascunho' }).click();

  await expect(page.getByRole('alert').filter({ hasText: 'data.steps' })).toBeVisible();
  await expect(page).toHaveURL(/\/conteudo\/novo/);
});

test('endereço mexido à mão não derruba a página', async ({ page }) => {
  await signIn(page, EDITOR);

  // Parâmetros repetidos ou sem sentido: a lista abre com o que der para aproveitar.
  await page.goto('/conteudo?tipo=term&tipo=lesson&q=api&q=x&pagina=abc&situacao=nada');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Conteúdo');
  await expect(page.getByLabel('Tipo')).toHaveValue('term');

  // Item que não existe: página de "não encontramos", não um erro.
  await page.goto('/conteudo/nao-e-um-id');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Não encontramos esta página');
});

test('conta sem perfil do painel não entra', async ({ page, request }) => {
  const email = `aluna-${Date.now()}@kivo.test`;
  // O cadastro exige aceitar os Termos e a Política na versão em vigor no servidor.
  const { terms_version } = await (await request.get(`${API}/api/v1/meta`)).json();
  const signup = await request.post(`${API}/api/v1/auth/signup`, {
    data: { name: 'Aluna', email, password: PASSWORD, accept_terms: true, terms_version },
  });
  expect(signup.ok()).toBe(true);

  await fillLogin(page, email);
  await expect(page.getByText('Sua conta não tem acesso ao painel.')).toBeVisible();
  await expect(page).toHaveURL(/\/entrar/);

  // Sem sessão, as páginas do painel mandam para a entrada.
  await page.goto('/conteudo');
  await expect(page).toHaveURL(/\/entrar/);
});
