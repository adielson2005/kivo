# ADR 0008 — Aulas para quem tem dificuldade de aprender

- **Status:** aceito · 2026-11-08
- **Pedido:** aulas mais intuitivas, que ensinem bem até quem tem dificuldade; mascote nas aulas; mais jogos e provas

## Decisão

A aula passa a ser guiada pelo mascote e oferece apoios que a pessoa usa quando quiser — ninguém é obrigado a usar, e nenhum apoio tira pontos.

| Apoio | Como funciona | Para quem ajuda |
|---|---|---|
| Fala do mascote (`say`) | A ideia principal da etapa em uma frase, com a palavra-chave em **negrito** | Quem se perde em textos longos |
| Explicar de outro jeito (`analogy`) | Botão "Não entendi bem" mostra uma comparação do dia a dia | Quem não entendeu da primeira forma |
| Pedir dica (`hint`) | Dica antes de responder; não tira pontos | Quem trava diante da pergunta |
| Alternativa já tentada | Ao tentar de novo, a opção errada fica de lado ("Você já tentou esta") e a dica aparece | Evita frustração e tentativa repetida |
| Ouvir | Lê a etapa em voz alta (`expo-speech`, pt-BR, sem rede) | Dislexia, baixa visão, quem cansa lendo |
| Texto maior e leitura facilitada | Aa na aula, nos jogos e no Perfil: 1×/1,15×/1,3× e mais espaço entre letras e linhas | Dislexia, baixa visão |
| Voltar | Volta uma etapa a qualquer momento | Quem precisa reler |
| Passo X de Y | Mostra onde a pessoa está | Ansiedade com tarefas longas |

**Provas** (6) não têm dica — todos respondem nas mesmas condições —, mas têm "Ouvir", texto ajustável, sem limite de tempo e refação ilimitada. Só a primeira resposta de cada questão conta.

**Jogos novos** seguem as mesmas regras: sem digitar, sem tempo obrigatório (no Desafio Relâmpago o relógio é opcional e vem desligado), erro com explicação e dica a partir do segundo erro.

## Consequências

- Conteúdo ficou maior: cada explicação pede `say` e `analogy`; cada questão de aula pede `hint`. Os testes de conteúdo exigem isso.
- "Ouvir" depende da voz instalada no aparelho/navegador; sem voz em português, a leitura pode sair com sotaque.
- Não validado com pessoas com dislexia ou TDAH — próximo passo é teste com usuários reais (ver docs/status.md).
