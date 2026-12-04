# LGPD no Kivo Lab — o que existe e onde

Resumo técnico do que o app e a API fazem para cumprir a Lei Geral de Proteção de Dados (Lei nº 13.709/2018). Os textos que o usuário lê estão em [`apps/mobile/src/content/legal.ts`](../apps/mobile/src/content/legal.ts) (Política de Privacidade e Termos de Uso).

> Isto não é parecer jurídico. Antes de abrir para o público, revise os textos com um profissional de direito e preencha o contato do encarregado (abaixo).

## Consentimento

| O quê | Onde | Como funciona |
|---|---|---|
| Caixinha no cadastro | `app/login.tsx`, `components/ui/CheckRow.tsx` | "Li e aceito os Termos de Uso e a Política de Privacidade", com links para os dois. Sem marcar, o cadastro não segue — nem no app, nem na API (`POST /auth/signup` exige `accept_terms: true` e a versão atual em `terms_version`). |
| Registro do aceite | `users.terms_version`, `users.terms_accepted_at` | Versão e data ficam na conta. O app guarda uma cópia (`store/consent.ts`). |
| Versão nova dos documentos | `legal.ts` (app) e `legal.py` (API) | Mudou o texto? Troque `TERMS_VERSION` nos dois (um teste da API confere que são iguais). Quem aceitou a anterior vê "Atualizamos os Termos e a Política" e aceita de novo (`POST /me/consent`) ou sai da conta. |
| Crianças (até 12 anos) | onboarding (`app/onboarding/age.tsx`), `users.guardian_consent_at` | Ao escolher a faixa "crianças", só dá para continuar com a caixinha "Sou pai, mãe ou responsável legal e autorizo…" (art. 14 §1º). A API recusa salvar a faixa "crianças" sem essa autorização. Competição pública começa desligada. |

Visitantes (sem conta) não precisam aceitar nada: tudo fica só no aparelho.

## Dados guardados na conta

| Dado | Tabela/coluna | Por quê |
|---|---|---|
| Nome, e-mail, faixa etária | `users` | Conta |
| Senha | `users.password_hash` (Argon2id) | Entrar. A senha em si nunca é guardada (nem no aparelho). Vazia em conta criada com Google. |
| Conta Google ligada (opcional) | `users.google_sub` | Entrar com Google. Do Google vêm só nome, e-mail verificado e esse identificador (escopos `openid email profile`); nada de contatos, arquivos ou outros dados. Política na versão 2026-11-16. |
| Perfil (opcional): nome de usuário, "sobre você", foto | `users.username`, `users.bio`, `user_avatars` | Editar perfil. A foto vem da galeria (sem câmera: `cameraPermission: false`) e o servidor a refaz em 320 × 320 JPEG **sem metadados** (`avatar.py`). Desde a política 2026-12-01, nome, @, foto e "sobre você" aparecem para quem procura a pessoa em Amigos (nunca e-mail, idade ou CPF). Crianças não têm foto nem "sobre você". |
| CPF (adolescentes e adultos, depois de criar a conta) | `users.document_digest` (HMAC-SHA256 com segredo), `users.document_hint` (2 últimos dígitos), `users.document_added_at` | Uma pessoa, uma conta (prevenção à fraude, legítimo interesse, art. 7º IX). **O CPF não é guardado.** Excluir a conta libera o CPF. Crianças não informam. Contas da equipe (perfis do painel, inclusive o dono) também não: o controle é para os alunos, não para quem opera. Política na versão 2026-12-01. Detalhes: docs/seguranca.md |
| Amigos | `users.public_id`, `friendships`, `user_blocks` | ID público, pedidos, amizades e bloqueios. Saem com a conta e entram na exportação. Crianças não usam. |
| Tentativas de conta duplicada | `document_attempts` (data, conta que tentou, conta dona, IP, impressão do CPF) | Segurança: a equipe vê no painel (Segurança) e pode suspender a conta. Saem junto com a conta que tentou. |
| Suspensão | `users.suspended_at`, `users.suspended_reason` | Conta suspensa pela equipe não entra; fica na auditoria. |
| Planos pagos (se assinar) | `subscriptions`, `payments`, `billing_checkouts`, `family_members`, `org_members` | Plano, situação, validade, valor, forma e data do pagamento. Cartão fica só com o Mercado Pago (operador). Compra única não manda dado da conta ao Mercado Pago; mensal manda o e-mail. Excluir a conta cancela a renovação antes. Política na versão 2026-11-18.2. Detalhes: docs/pagamentos.md |
| Perfil de estudo (onboarding) | `users.profile` | Montar a trilha; não pedir de novo a cada login |
| Preferências (tema, leitura, voz…) | `users.preferences` | As mesmas em qualquer aparelho |
| Biblioteca (favoritos, termos vistos) | `users.library` | Idem |
| Progresso | `progress_events` | XP, trilha, missões e conquistas (o servidor calcula o XP) |
| Sessões | `refresh_tokens` (só o hash) | Continuar conectado; expiram em 30 dias |
| Consentimentos | `users.terms_*`, `users.guardian_consent_at` | Prova do aceite |

Não guardamos: IP no banco (só na memória, por minutos, para limitar tentativas de senha e geração de voz — a exceção é o registro de tentativa de conta duplicada pelo CPF, acima), localização, contatos, câmera, microfone. O `expo-audio` foi configurado **sem** permissão de microfone. Não há publicidade, rastreadores nem analytics de terceiros.

A voz (`GET /speech`) recebe só o texto do conteúdo; o áudio é guardado por texto, sem ligação com a conta. Por padrão (modelo Kokoro) nada sai para fora: a fala é gerada na própria API. Se o servidor for configurado com o provedor ElevenLabs (`KIVO_TTS_PROVIDER=elevenlabs`), esse mesmo texto do conteúdo — e só ele, nunca dado de usuário — é enviado ao ElevenLabs para virar áudio.

## Direitos do titular (art. 18) dentro do app

**Perfil → Privacidade e dados** (`app/privacy.tsx`) reúne tudo:

- **O que guardamos** e onde (na conta ou só no aparelho).
- **Documentos**: Política de Privacidade e Termos de Uso (`/legal/privacy`, `/legal/terms`, abertos inclusive antes de criar a conta).
- **Seus consentimentos**: versão e data do aceite; autorização do responsável.
- **Baixar meus dados** (acesso e portabilidade): `GET /me/export` devolve um JSON com conta, consentimentos, perfil, preferências, biblioteca, progresso e sessões abertas — sem senha nem hashes. Na web baixa o arquivo; no celular abre o compartilhamento do sistema. Visitantes baixam o que está no aparelho.
- **Corrigir**: no Perfil.
- **Excluir a conta e os dados**: `DELETE /me` (pede a senha); apaga conta, progresso e sessões na hora (ON DELETE CASCADE).
- **Contato do encarregado**: `EXPO_PUBLIC_PRIVACY_EMAIL` (no build do app). Sem ele, o texto aponta para "o canal de contato informado na loja ou no site". **Preencha antes de publicar.**

Ao sair da conta, o que é pessoal (perfil, biblioteca, consentimento, progresso) sai do aparelho e volta ao entrar; os ajustes de tela do aparelho ficam.

## Segurança (art. 46)

- HTTPS obrigatório no servidor (HSTS), senha com Argon2id, tokens de acesso curtos e renovação rotativa com detecção de reuso, limite de tentativas de senha.
- Servidor de teste (`KIVO_ENV=staging`) e produção (`prod`) recusam subir com segredo fraco, SQLite, CORS `*` ou origens sem `https://`; `/docs` fechado; corpo de requisição limitado (`KIVO_MAX_BODY_BYTES`); hosts permitidos (`KIVO_ALLOWED_HOSTS`).
- Site: CSP (só scripts do próprio site), `frame-ancestors 'none'`, HSTS, `Permissions-Policy` sem câmera/microfone/localização (`apps/mobile/vercel.json` e `render.yaml`).
- Painel: só perfis autorizados, cada ação no registro de auditoria.

## Pendências conhecidas

- Contato do encarregado (DPO) e revisão jurídica dos textos.
- Verificação real de que quem autoriza é mesmo o responsável (hoje é a declaração na caixinha).
- Na web, o token de renovação fica num cookie `HttpOnly` que nenhum script da página lê (no celular, no cofre do sistema); o token de acesso (15 min) fica só na memória. A CSP fecha para onde a página pode mandar dados.
- Troca de senha e "sair de todos os aparelhos" ainda não existem.
- Plano de resposta a incidentes (aviso à ANPD e aos titulares) precisa de um responsável definido.
