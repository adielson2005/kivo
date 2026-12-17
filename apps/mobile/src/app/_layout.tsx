import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BrandSplash } from '@/components/brand/BrandSplash';
import { ConsentUpdate } from '@/components/legal/ConsentUpdate';
import { ToastHost } from '@/components/ui/ToastHost';
import { applyHolidayFavicon } from '@/lib/holidayFavicon';
import { isHolidaySeason } from '@/lib/season';
import { warmUpServerVoice } from '@/lib/serverVoice';
import { startCatalogSync } from '@/services/catalog';
import { startSync } from '@/services/sync';
import { useCatalog } from '@/store/catalog';
import { useLibrary } from '@/store/library';
import { usePreferences } from '@/store/preferences';
import { useProfile } from '@/store/profile';
import { useProgress } from '@/store/progress';
import { isRemoteAccount, useSession } from '@/store/session';
import { useSync } from '@/store/sync';
import { kivoFonts } from '@/theme/fonts';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

void SplashScreen.preventAutoHideAsync();

const persisted = [usePreferences, useProfile, useProgress, useLibrary, useSession, useSync, useCatalog];

/** Espera todas as stores persistidas carregarem do armazenamento local. */
function useHydrated() {
  const [hydrated, setHydrated] = useState(() => persisted.every((s) => s.persist.hasHydrated()));
  useEffect(() => {
    if (hydrated) return;
    const check = () => {
      if (persisted.every((s) => s.persist.hasHydrated())) setHydrated(true);
    };
    const unsubs = persisted.map((s) => s.persist.onFinishHydration(check));
    check();
    return () => unsubs.forEach((u) => u());
  }, [hydrated]);
  return hydrated;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(kivoFonts);
  const hydrated = useHydrated();
  const [splashDone, setSplashDone] = useState(false);
  const ready = (fontsLoaded || !!fontError) && hydrated;
  const finishSplash = useCallback(() => setSplashDone(true), []);

  // Com a API configurada, envia a fila de progresso e acompanha a volta ao app (sem API, não faz nada).
  useEffect(() => (hydrated ? startSync() : undefined), [hydrated]);
  // E confere se o painel publicou conteúdo novo (o guardado já valeu ao abrir).
  useEffect(() => (hydrated ? startCatalogSync() : undefined), [hydrated]);
  // Acorda a voz do app (servidor gratuito dorme): o primeiro "Ouvir" já sai nela.
  // No modo baixo consumo, não acorda o servidor — a voz sai no aparelho.
  useEffect(() => {
    if (!usePreferences.getState().dataSaver) warmUpServerVoice();
  }, []);
  // No site, põe o gorro no ícone da aba durante a temporada (some sozinho depois).
  useEffect(() => applyHolidayFavicon(), []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AppShell ready={ready} />
          {!splashDone ? <BrandSplash ready={ready} onDone={finishSplash} /> : null}
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function AppShell({ ready }: { ready: boolean }) {
  const { c, scheme } = useTheme();
  const onboarded = useProfile((s) => s.onboarded);
  const documentRequired = useProfile((s) => s.documentRequired);
  const session = useSession((s) => s.session);
  const signedIn = session !== null;
  const holiday = isHolidaySeason();
  // Conta online de adolescente ou adulto sem CPF: só segue depois de informar (uma pessoa, uma conta).
  const needsDocument = isRemoteAccount(session) && documentRequired;
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: c.bg, card: c.bg, text: c.text, border: c.border, primary: c.accent },
  };

  if (!ready) return null;

  return (
    <NavThemeProvider value={navTheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        {/* Ordem importa: a primeira tela disponível é onde o app abre. */}
        <Stack.Protected guard={signedIn && onboarded && !needsDocument}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="lesson/[id]" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/algorithm" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/bug-hunt" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/complete-code" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/memory" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/lightning" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/database" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/binary" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/trace" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/gates" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/guess" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/sort" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/pattern" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/robot" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/hanoi" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/graph" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/cipher" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/rgb" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/detective" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/network" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/ui-builder" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/ai-review" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/password" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/phishing" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/stack" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/flow" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/pixels" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/terminal" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/types" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/bst" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="game/states" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          {/* Especial de Natal: as telas só existem na temporada (01/12 até o fim de 01/01).
              Fora dela, um link antigo para um jogo de Natal não abre (ver src/lib/season.ts). */}
          <Stack.Protected guard={holiday}>
            <Stack.Screen name="game/natal-treno" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
            <Stack.Screen name="game/natal-fabrica" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
            <Stack.Screen name="game/natal-pisca" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
            <Stack.Screen name="game/natal-lista" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
            <Stack.Screen name="game/natal-rota" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
            <Stack.Screen name="game/natal-meias" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
            <Stack.Screen name="game/natal-esteira" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
            <Stack.Screen name="game/natal-prateleira" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
            <Stack.Screen name="game/natal-biscoitos" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
            <Stack.Screen name="game/natal-golpe" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
            <Stack.Screen name="game/natal-sueter" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
            <Stack.Screen name="game/natal-saco" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
            <Stack.Screen name="game/natal-batalha" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
            <Stack.Screen name="game/natal-defesa" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          </Stack.Protected>
          <Stack.Screen name="games" />
          <Stack.Screen name="subject/[id]" />
          <Stack.Screen name="video/[id]" />
          <Stack.Screen name="practice/[id]" />
          <Stack.Screen name="career/[id]" />
          <Stack.Screen name="roadmap/[id]" />
          <Stack.Screen name="dictionary/index" />
          <Stack.Screen name="dictionary/[id]" />
          <Stack.Screen name="missions" />
          <Stack.Screen name="mentor" />
          <Stack.Screen name="flashcards" />
          <Stack.Screen name="portfolio" />
          <Stack.Screen name="first-job" />
          <Stack.Screen name="community" />
          <Stack.Screen name="duel" />
          <Stack.Screen name="certificates" />
          <Stack.Screen name="projects" />
          <Stack.Screen name="parents" />
          <Stack.Screen name="parents-report" />
          <Stack.Screen name="privacy" />
          <Stack.Screen name="plans" />
          <Stack.Screen name="profile-edit" />
          <Stack.Screen name="friends" />
          <Stack.Screen name="user/[id]" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && onboarded && needsDocument}>
          <Stack.Screen name="document" options={{ animation: 'fade', gestureEnabled: false }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !onboarded}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        {/* Entrada: sem sessão, ou visitante que quer entrar/criar conta (pelo Perfil). */}
        <Stack.Protected guard={!signedIn || session.kind === 'guest'}>
          <Stack.Screen name="login" options={{ animation: 'fade' }} />
        </Stack.Protected>
        {/* Termos e Política: abertos para todos, inclusive antes de criar a conta. */}
        <Stack.Screen name="legal/[doc]" />
      </Stack>
      <ToastHost />
      <ConsentUpdate />
    </NavThemeProvider>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
