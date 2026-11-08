# ADR 0005 — Nome do produto: Kivo Lab

- **Status:** aceito · 2026-11-08
- **Decisão de:** dono do produto

## Contexto

Uma busca preliminar na web (não é parecer jurídico) encontrou outros usos de "Kivo":

- **KIVO**, marca nominativa registrada nos EUA (USPTO) para software (classe 9), em nome de Kivo Healthcare LLC.
- **Kivo**, software de gestão de documentos para laboratórios de ciências da vida (Portland, EUA).
- **Kivo Ora**, pedido de registro pendente nos EUA para aplicativo de ingressos e pagamentos.
- Nenhuma edtech brasileira chamada "Kivo" apareceu na busca. **O INPI não foi consultado.**

Opções avaliadas: **Kivoteca** (sem nenhum resultado na busca), **Kivora** (apenas um projeto de hackathon) e **KIVO + complemento**.

## Decisão

O produto passa a se chamar **Kivo Lab**. O símbolo "K-caminho", as cores e o ícone do app não mudam; o wordmark ganha "lab" no mesmo traço monolinear.

## Riscos conhecidos

- Em disputas de marca, palavras descritivas como "Lab" costumam pesar pouco: o elemento dominante continua sendo "Kivo".
- "Kivo Lab" fica próximo do software de laboratório chamado Kivo (área diferente — ciências da vida —, mas também software).

## Antes do lançamento (obrigatório)

1. Busca de anterioridade no INPI para "Kivo" e "Kivo Lab", classes **9** (software), **41** (educação) e **42** (SaaS).
2. Parecer de advogado ou agente de propriedade industrial.
3. Pedido de registro da marca mista (símbolo + "kivo lab") se o caminho estiver livre.
4. Domínios e perfis em redes sociais.

Se o parecer indicar risco, as alternativas já avaliadas (Kivoteca, Kivora) mantêm o mesmo símbolo.

## O que mudou no código

Nome exibido, `app.json` (`name`, `slug`, `scheme`, `bundleIdentifier`, `package`), wordmark (`brand/build.mjs` e `components/brand/Logo.tsx`), textos e documentação. Identificadores internos (chaves de armazenamento `kivo.*`, pacote `@kivo/mobile`) foram mantidos para não apagar o progresso salvo dos testes.
