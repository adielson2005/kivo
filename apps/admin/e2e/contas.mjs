/**
 * Cria na API as contas que o teste de ponta a ponta usa. Pode rodar de novo: conta que já
 * existe fica como está. Os perfis são dados depois, pela linha de comando da API:
 *
 *   python -m kivo_api.manage set-role editor@kivo.test editor
 *   python -m kivo_api.manage set-role revisor@kivo.test reviewer
 *
 * Só para banco descartável (desenvolvimento e CI).
 */
const API = (process.env.KIVO_API_URL ?? 'http://127.0.0.1:8000').replace(/\/+$/, '');
// Mesmo padrão de painel.spec.ts.
const PASSWORD = process.env.E2E_PASSWORD ?? 'painel-e2e-123';

const ACCOUNTS = [
  { name: 'Editor de teste', email: 'editor@kivo.test' },
  { name: 'Revisora de teste', email: 'revisor@kivo.test' },
];

// O cadastro exige aceitar os Termos e a Política na versão em vigor no servidor.
const { terms_version } = await (await fetch(`${API}/api/v1/meta`)).json();

for (const account of ACCOUNTS) {
  const response = await fetch(`${API}/api/v1/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...account, password: PASSWORD, accept_terms: true, terms_version }),
  });
  if (response.status !== 201 && response.status !== 409) {
    console.error(`${account.email}: a API respondeu ${response.status}.`, await response.text());
    process.exit(1);
  }
  console.log(`${account.email}: ${response.status === 201 ? 'criada' : 'já existia'}`);
}
