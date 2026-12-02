# ADR 0011 — App ligado à API: contas reais e progresso sincronizado

- **Status:** aceito · 2026-11-10
- **Pedido:** ligar o app à API (depois do ADR 0010)

## Decisão

- **Dois modos, escolhidos pela configuração.** Com `EXPO_PUBLIC_API_URL` (ver `apps/mobile/.env.example`), o app usa contas da API e sincroniza o progresso. Sem ela — como no APK de prévia, que não tem servidor no ar —, tudo continua só no aparelho, como no protótipo (ADR 0009). A tela de entrada diz em qual modo está.
- **Tokens:** o de acesso (15 min) fica só na memória; o de renovação fica no **Expo SecureStore** (Keychain/Keystore). A renovação acontece sozinha, **uma por vez** — duas renovações com o mesmo token contariam como reuso e derrubariam a sessão (ADR 0010; desde o [ADR 0012](0012-painel-e-catalogo-com-revisao.md) a API tolera o reuso em até 30 s, e o app continua renovando uma por vez). Se o servidor recusar a renovação, a sessão termina e a tela de entrada avisa. A senha só vai para a API e nunca é guardada no aparelho.
- **Offline primeiro, com fila de eventos.** O app continua calculando XP, missões e conquistas na hora (resposta instantânea, funciona sem internet). Com uma conta da API, cada ação também vira um evento com **UUID gerado no aparelho** numa fila persistida, enviada em lotes: logo depois da ação, ao abrir o app e ao voltar para ele; sem conexão, com espera crescente (15 s até 5 min). O servidor ignora repetidos, então reenviar é seguro. Evento que o servidor recusa sai da fila, para não travar os outros.
- **O XP nunca vai no evento.** O app manda o resultado bruto (aula concluída, XP-base e erros da fase, total de perguntas do Relâmpago, resposta certa ou errada) e o servidor recalcula com as mesmas regras — agora incluindo a regra própria do Desafio Relâmpago.
- **Dono do progresso.** O aparelho sabe de qual conta é o progresso guardado nele:
  - progresso de **visitante** passa para a conta ao entrar ou criar a conta (inclusive atividades antigas, com um UUID estável derivado do id antigo);
  - progresso de **outra conta** é apagado daqui (já está no servidor dela) e não se mistura.
- **Restaurar ao entrar.** Depois de enviar a fila, o app baixa o histórico da conta (`GET /api/v1/progress/events`, paginado) e o reproduz com as mesmas regras, **mantendo os mesmos ids**, sem avisos na tela e sem reenviar nada. Assim o progresso aparece em outro aparelho ou depois de sair da conta. As gravações locais ficam seguradas durante a reprodução e são feitas uma vez no fim.
- **Sair e excluir.** Sair tenta salvar o que falta; se ainda sobrar algo sem conexão, o Perfil avisa quantas ações se perderiam antes de confirmar. O progresso da conta sai do aparelho (volta ao entrar). **Excluir a conta** pede a senha de novo e apaga tudo, no servidor e no aparelho. O Perfil mostra o estado da sincronização ("Tudo salvo na sua conta", "3 ações esperando conexão").
- **TanStack Query ainda não entrou:** não há tela lendo dados do servidor — a sincronização é a fila própria, idempotente. Ele entra junto com o catálogo de conteúdo vindo da API.

## Consequências

- Revisão inteligente: as respostas feitas como **visitante** não viram eventos (só aulas, fases, desafios, termos e profissões são levados para a conta); depois de entrar, todas as respostas sincronizam.
- O progresso de **outro aparelho** chega ao **entrar**; com os dois aparelhos abertos ao mesmo tempo, um não vê o outro até a próxima entrada. Puxar novidades periodicamente fica para depois.
- **Na web**, o SecureStore não existe. Desde dezembro de 2026 o token de renovação fica num cookie `HttpOnly; Secure; SameSite=Strict` em `/api/v1/auth`, que só a API lê (`services/api/src/kivo_api/webcookie.py`); o app web manda `X-Kivo-Client: web` e o corpo vazio. Antes ele ficava no localStorage: quem ainda tem o token lá manda uma última vez e passa para o cookie.
- **Contas de crianças:** a especificação pede proteção reforçada (LGPD). Antes de abrir contas para menores, é preciso o consentimento dos responsáveis — hoje a tela só orienta criar a conta junto com um responsável.
- A recuperação de senha por e-mail continua fora (depende de um provedor de e-mail); a tela diz isso.
