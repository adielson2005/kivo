# ADR 0009 — Tela de entrada e conta local no protótipo

- **Status:** aceito · 2026-11-09
- **Pedido:** página de login impressionante, com o mascote e a mesma identidade visual

## Decisão

- **`/login` é a porta de entrada** quando não há sessão: **Entrar**, **Criar conta** ou **Explorar sem conta** (visitante). Depois, o app segue para o onboarding (primeira vez) ou direto para o Início. Visitantes podem entrar mais tarde pelo Perfil; **Sair da conta** volta para cá.
- **O mascote de corpo inteiro acompanha o formulário** (`domain/loginMascot.ts`): acena ao chegar, "anota" enquanto o e-mail é digitado, **tampa os olhos com as palmas** quando o foco vai para a senha (pose nova `cover`), **espia por entre os dedos** se a senha ficar visível — com um alerta para conferir se ninguém está olhando a tela —, ajuda no erro e comemora ao entrar. No celular, o palco fica fixo e encolhe enquanto se digita, para o mascote não sair de vista com o teclado aberto.
- **Identidade:** palco marinho com brilho azul, grade de pontos, órbitas tracejadas com o **ponto laranja** girando, trechos de código flutuando; formulário em cartão marfim. No desktop, duas colunas.
- **Conta só local, por enquanto.** Ainda não há servidor; `services/auth.ts` valida os campos e cria uma sessão neste aparelho. **A senha nunca é guardada** (um teste garante), nenhum dado sai do aparelho e "esqueci minha senha" explica que nenhum e-mail é enviado. A tela diz isso com todas as letras.

## Consequências

- Qualquer senha com formato válido "entra" — é um protótipo do fluxo, não proteção de conta. Não usar para dados reais.
- Quando a API existir (Fase 5: FastAPI, Argon2id, tokens com rotação no Expo SecureStore), só `services/auth.ts` muda; a tela já trata erros por campo.
- Login social (Google/Apple) ficou de fora até haver OAuth configurado — botão que não funciona seria pior que botão nenhum.
