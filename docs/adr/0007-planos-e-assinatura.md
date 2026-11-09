# ADR 0007 — Tela de planos e assinatura

- **Status:** aceito · 2026-11-08
- **Base:** seção 19 da especificação (planos opcionais, Google Play Billing / Apple IAP validados no backend, "não simule transações reais")

## Contexto

O protótipo citava os planos só em texto (Perfil e Biblioteca). Faltavam comparação, contratação, gerenciamento, histórico e cancelamento. Ainda não existe backend nem conta de loja configurada.

## Decisão

- **Uma tela `/plans`** com: ciclo mensal/anual, os quatro planos (Free, Pro R$ 14,90, High R$ 24,90, Max R$ 39,90; anual com ~17% de economia), comparação lado a lado, "o que nunca é pago" e gerenciamento (plano atual, histórico, trocar/cancelar, restaurar).
- **Nenhuma compra simulada.** "Assinar" abre um painel que explica o caminho real (confirmação na loja → validação do recibo no servidor → recursos liberados) e avisa que, nesta versão, nada é cobrado. Não existe estado de "assinante" falso.
- **Crianças** veem que só um responsável pode assinar.
- Preços e benefícios são dados (`src/content/plans.ts`) e passam a vir do backend e do painel administrativo. Testes garantem os valores da especificação e que profissões, roadmaps, aulas, jogos, avaliações, dicionário e certificados estão incluídos em todos os planos.

## Próximos passos

1. Backend: produtos e planos no banco, endpoint de validação de recibo (Google Play Developer API / App Store Server API) e notificações de servidor (renovação, cancelamento, reembolso).
2. App: `react-native-iap` (ou equivalente) para abrir a folha nativa da loja; o estado do plano vem só do backend.
3. Histórico de cobranças real e área do responsável para aprovar compras de contas infantis.
