# ADR 0010 — API: contas, sessões e progresso

- **Status:** aceito · 2026-11-09
- **Pedido:** começar o backend

## Decisão

- **Python 3.12 + FastAPI + SQLAlchemy 2 assíncrono + Alembic**, em `services/api` (a stack da especificação). **PostgreSQL** em produção; **SQLite** para rodar e testar sem instalar nada. Os modelos usam tipos portáveis (UUID; JSON, que vira JSONB no PostgreSQL), e o CI roda a suíte inteira nos dois bancos, inclusive a migração comparada com os modelos.
- **Senhas com Argon2id** (RFC 9106: 64 MiB, t=3, p=4), calculadas fora do laço de eventos. Login com e-mail inexistente gasta o mesmo tempo de uma senha errada e recebe a mesma mensagem: ninguém descobre quem tem conta. Se os parâmetros ficarem mais fortes, o hash é refeito no próximo login.
- **Sessão com dois tokens:**
  - *acesso*: JWT HS256 de 15 min (`sub`, `role`, `type`, `iss`, `jti`). O papel é conferido no banco a cada pedido, não no token.
  - *renovação*: valor aleatório opaco (não é JWT), guardado **só como hash SHA-256**. Cada uso troca o token (rotação). **Usar de novo um token já trocado derruba a sessão inteira** (a família de tokens) — é sinal de cópia. Sair encerra só a sessão daquele aparelho. *(Atualização — [ADR 0012](0012-painel-e-catalogo-com-revisao.md): o reuso em até 30 s do primeiro uso é tolerado, para renovações quase simultâneas.)*
- **Tentativas de senha limitadas** por e-mail + IP (5 em 5 min → `429` com `Retry-After`), em memória e com teto de uso; a mesma interface vai para o Redis quando houver mais de uma instância.
- **Exclusão de conta** (`DELETE /me`) pedindo a senha de novo: apaga sessões e progresso (LGPD; Apple e Google também exigem).
- **XP calculado no servidor.** O app manda *o que aconteceu* (aula concluída, fase com X erros, resposta certa); a API decide quanto vale, com as mesmas regras do app (`rules.py` é um porte 1:1, testado com os mesmos casos e conferido contra o código TypeScript). XP enviado pelo app é ignorado.
  - **Idempotência:** cada evento tem um id gerado no app; reenviar não conta de novo.
  - **Sem "farm":** aula refeita vale 5; fase de jogo só paga a melhora sobre o melhor resultado; desafio rápido, termo e profissão só na primeira vez. O XP-base de fase tem teto (50) até o catálogo de fases estar no servidor.
  - **Sequência de dias no dia local** de quem estudou (o fuso vem no horário do evento). Relógio adiantado não antecipa a sequência: evento no futuro vale como agora.
  - Os lotes de uma mesma pessoa são processados um de cada vez (trava da linha do usuário no PostgreSQL), para dois envios simultâneos não pagarem o XP cheio duas vezes.
- **Erros com mensagem pronta para a tela** (`detail.message` e `detail.errors` por campo), nas mesmas palavras do app.

## Consequências

- O app passou a usar a API no [ADR 0011](0011-app-ligado-a-api.md) (tokens no SecureStore, fila offline de eventos, restauração ao entrar).
- Enquanto o conteúdo (aulas, fases, termos) só existir no app, a API não sabe se um `ref_id` existe: um app adulterado consegue XP inventando aulas. Isso fecha quando o catálogo vier para o servidor (painel administrativo). Até lá, XP não deve valer prêmio nem ranking público. *(Fechado no [ADR 0012](0012-painel-e-catalogo-com-revisao.md): só conteúdo publicado no catálogo dá XP.)*
- O token de acesso continua valendo até expirar (no máximo 15 min) depois de sair ou de um reuso detectado — é o preço de não consultar uma lista de bloqueio a cada pedido.
- O app precisa ter **uma renovação em andamento por vez**: duas renovações com o mesmo token contam como reuso e encerram a sessão. *(ADR 0012: só depois de 30 s do primeiro uso.)*
- Recuperação de senha por e-mail ficou de fora: depende de um provedor de e-mail configurado.
- Com o Argon2 em força de produção, cadastro e login levam cerca de 0,5 s na máquina de desenvolvimento.
