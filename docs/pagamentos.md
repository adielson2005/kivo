# Pagamentos (Mercado Pago)

Planos pagos do Kivo Lab: Pro, High, Max, **Família** (titular + até 4 contas) e **plano escolar**
(vagas por aluno). Formas: mensal recorrente no cartão, anual (Pix, cartão em até 12x ou boleto) e
avulso no Pix (1 ou 3 meses). Os fundamentos continuam grátis; nenhum plano vende XP, ranking ou
certificado.

Código: `services/api/src/kivo_api/billing/` (ofertas, cliente do Mercado Pago, regras) e
`routers/billing.py` (rotas). App: `apps/mobile/src/app/plans.tsx` e `services/billing.ts`.

## Planos fechados (situação atual)

Por enquanto só o plano Free está disponível. Duas chaves, ambas desligadas por padrão:

- **App:** `EXPO_PUBLIC_PAID_PLANS=on` mostra a tela completa de planos. Desligada, a tela mostra só o Free e o app nunca abre o checkout.
- **API:** `KIVO_PAID_PLANS_OPEN=true` aceita compras novas. Desligada, `POST /billing/checkout` responde 403 e `/billing/offers` sai com `enabled: false`. Avisos (webhook), conferência e cancelamento de compras antigas continuam funcionando.

Para abrir os planos, ligue as duas e publique de novo.

## Segurança

| Risco | Proteção |
|---|---|
| Dados de cartão vazarem | O pagamento acontece no **checkout do Mercado Pago**. Cartão nunca passa pelo app nem pela API (escopo PCI mínimo). |
| App adulterado mudar o preço | O app manda só o `offer_id`. Valor, prazo e formas saem de `billing/offers.py`. |
| Aviso (webhook) falso | Assinatura `x-signature` conferida com HMAC-SHA256 e a assinatura secreta, em tempo constante. Sem a assinatura certa: 401, nada muda. |
| Aviso verdadeiro com dados trocados | O corpo do aviso é ignorado: o pagamento/assinatura é **buscado de novo na API do Mercado Pago** com o token do servidor. Moeda (BRL), valor e referência precisam bater com a compra; se não, nada é liberado e fica registrado (`billing.mismatch`). |
| Aviso atrasado ou perdido | Ao voltar do checkout, o app consulta a compra e o servidor **confere direto no Mercado Pago** (busca pela referência da compra, com o token do servidor), com as mesmas regras do aviso. Só a própria conta consulta a própria compra. |
| Aviso repetido / reenviado | Cada aviso é guardado (`webhook_events`) e cada pagamento só vale uma vez (`payments.provider_payment_id` único + `applied`). |
| Estorno ou contestação | O acesso liberado por aquele pagamento sai na hora em que o Mercado Pago avisa. |
| Cobrança duplicada por rede instável | Toda criação no Mercado Pago leva `X-Idempotency-Key`. |
| Robôs e abuso | Limites: 8 compras iniciadas por hora por conta; 240 avisos/min por IP; 8 tentativas de código a cada 15 min (códigos de família/escola não dão para adivinhar). |
| Códigos vazarem do banco | Convites e códigos de escola são guardados só como hash SHA-256. Convite de família: uso único, 7 dias. |
| Menores contratando | Só contas de adultos compram (`403` para crianças e adolescentes). Crianças entram pelo plano Família (o responsável paga) ou pela escola. |
| Cobrança depois de excluir a conta | Excluir a conta **cancela a renovação no Mercado Pago antes**; se o Mercado Pago não responder, nada é apagado (tente de novo). |
| Simular pagamento | Sem credenciais, as rotas respondem 503 e o app diz que os planos pagos não estão ativos. Nada é fingido. |
| Ações da equipe | Reembolso, criação de escola, código, link de pagamento e ativação manual exigem permissão (`billing.manage`, só admin) e ficam na auditoria. Suporte só consulta (`billing.read`). |
| Segredos | Access Token e assinatura secreta só em variáveis de ambiente (`SecretStr`, nunca em log). Em servidor, a API não sobe com token sem assinatura secreta. |

LGPD: guardamos só plano, situação, validade, valor, forma e data de cada pagamento. Numa compra
única nenhum dado da conta vai ao Mercado Pago (só uma referência aleatória); no mensal, vai o
e-mail (exigido para a assinatura). Exportar os dados inclui assinaturas e pagamentos. Direito de
arrependimento (7 dias, CDC art. 49): reembolso pelo painel (`POST /admin/billing/payments/{id}/refund`).

## Configurar (você faz no painel do Mercado Pago)

1. Em <https://www.mercadopago.com.br/developers/panel/app>, crie uma aplicação ("Pagamentos online",
   produto **Checkout Pro** e **Assinaturas**).
2. **Credenciais de teste**: copie o **Access Token de teste** (começa com `TEST-`). Crie também
   **contas de teste** (vendedor e comprador) em "Contas de teste" para pagar no sandbox.
3. **Webhooks** (Notificações > Webhooks), modo de teste e depois produção:
   - URL: `https://<sua-api>/api/v1/billing/webhook` (ex.: `https://kivo-api-d46p.onrender.com/api/v1/billing/webhook`);
   - eventos: **Pagamentos** e **Planos e assinaturas**;
   - clique em **Salvar configurações** e **confirme na janela que abre** (sem confirmar, nada fica salvo
     e nenhum aviso chega);
   - copie a **assinatura secreta** com o campo à mostra (ícone de olho) e inteira. O botão de seta circular
     gera outra: se usar, troque a variável de novo. Para conferir, use "Simular notificação" (Pagamentos):
     a resposta deve ser **200**; **401** é assinatura diferente (o log da API diz "o segredo não confere").
4. Nas variáveis da API (Render e/ou Vercel), defina:

   | Variável | Valor |
   |---|---|
   | `KIVO_MERCADOPAGO_ACCESS_TOKEN` | Access Token (teste: `TEST-...`; produção: `APP_USR-...`) |
   | `KIVO_MERCADOPAGO_WEBHOOK_SECRET` | assinatura secreta do webhook |
   | `KIVO_APP_URL` | endereço do app web (para onde a pessoa volta), ex.: `https://kivo-delta-lilac.vercel.app` |
   | `KIVO_PUBLIC_API_URL` | endereço desta API (só conferência) |

5. Faça um deploy e teste com a conta compradora de teste. Só troque para as credenciais de produção
   depois de conferir: compra, aviso, plano ativo, cancelamento e reembolso.

Atenção:
- O Mercado Pago pede que o e-mail do pagador da assinatura mensal seja o da conta Mercado Pago que
  paga; no sandbox, use o e-mail da conta compradora de teste.
- **Google Play**: se o app for publicado na Play Store, a venda de assinaturas digitais dentro do
  app Android precisa seguir a política de pagamentos do Google (Play Billing, ou o programa de
  faturamento alternativo onde ele existe). O checkout do site não tem essa restrição.

## Preços

Em `billing/offers.py` (servidor) e `apps/mobile/src/content/plans.ts` (app) — um teste confere que
são iguais. Família (R$ 29,90/mês, R$ 299/ano) e escola (R$ 4,90 por aluno/mês) são valores
iniciais: ajuste nos dois arquivos.

## Plano escolar

1. A escola pede proposta pelo app (Planos › Plano escolar) — aparece em `GET /admin/org-requests`.
2. A equipe cria a escola (`POST /admin/orgs`: nome, vagas, plano) e gera o código dos alunos
   (`POST /admin/orgs/{id}/code`; o código aparece uma vez).
3. Pagamento: link do Mercado Pago (`POST /admin/orgs/{id}/checkout` com os meses) ou, para
   prefeituras (empenho/transferência), ativação manual com justificativa (`POST /admin/orgs/{id}/activate`).
4. Os alunos entram com a própria conta em Planos › Tenho um código. Sem dados extras dos alunos.
