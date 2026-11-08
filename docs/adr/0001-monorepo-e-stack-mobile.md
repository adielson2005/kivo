# ADR 0001 — Monorepo pnpm e stack do app mobile

- **Status:** aceito · 2026-11-08
- **Contexto:** a especificação define TypeScript no mobile/admin, Python no backend e um monorepo simples.

## Decisão

- Monorepo com **pnpm 10.34.9** (fixado em `packageManager`). O pnpm 12 é o mais recente, mas o Corepack instalado (0.34) não o executa; o Expo documenta suporte a workspaces pnpm com instalações isoladas desde o SDK 54.
- App em **Expo SDK 58** (React Native 0.88, React 19.3, TypeScript 6 strict, React Compiler ligado), criado com `create-expo-app` e versões alinhadas a `expo/bundledNativeModules.json`.
- **Expo Router 58** com `Stack.Protected` para o onboarding e abas próprias via `expo-router/ui`.
- **Reanimated 4** + Worklets para animações; **react-native-svg** para marca, ilustrações e mapa.
- **Zustand 5** (com `persist` + AsyncStorage) para estado local.
- **lucide-react-native** como família única de ícones (ISC, mantida, consistente).
- Fontes **Manrope** (interface) e **JetBrains Mono** (código e rótulos) via `@expo-google-fonts`.

## Adiadas de propósito (sem uso real ainda)

TanStack Query, React Hook Form, Zod, Expo SecureStore, Expo Notifications, FlashList. Entram junto com a API e a autenticação (Fase 5), quando resolvem um problema concreto.

## Consequências

- Python/FastAPI não está no workspace pnpm; ficará em `services/api` com `uv`.
- `pnpm` 10 ignora scripts de build não aprovados (`@parcel/watcher`, `fb-dotslash`); o único efeito visto foi o aviso de DevTools no `expo start`, sem impacto no app.
