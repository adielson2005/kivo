import { useRouter } from 'expo-router';
import { ArrowRight, BookOpen, Eye, EyeOff, Gamepad2, Gift, Info, LockKeyhole, Mail, Route, UserRound, X, type LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, type TextInputInstance, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthField } from '@/components/auth/AuthField';
import { AuthTabs } from '@/components/auth/AuthTabs';
import { Captcha, captchaSupported } from '@/components/auth/Captcha';
import { Confetti } from '@/components/auth/Confetti';
import { GoogleButton } from '@/components/auth/GoogleButton';
import { LoginStage } from '@/components/auth/LoginStage';
import { PasswordMeter } from '@/components/auth/PasswordMeter';
import { KivoLogo } from '@/components/brand/Logo';
import { MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { CheckRow, InlineLink } from '@/components/ui/CheckRow';
import { IconButton } from '@/components/ui/IconButton';
import { TextLink } from '@/components/ui/Section';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import {
  type AuthField as Field,
  type AuthMode,
  emailError,
  type FieldErrors,
  firstErrorField,
  passwordStrength,
  validateAuth,
} from '@/domain/auth';
import { type LoginStatus, loginMood } from '@/domain/loginMascot';
import { useLayout } from '@/hooks/useLayout';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { auth } from '@/services/auth';
import { apiEnabled, googleSignInEnabled } from '@/services/config';
import { useProfile } from '@/store/profile';
import { type Session, useSession } from '@/store/session';
import { useGlass } from '@/theme/glass';
import { useTheme } from '@/theme/ThemeProvider';
import { gutter, radius, space } from '@/theme/tokens';

/** Tempo da comemoração do mascote antes de entrar no app. */
const CELEBRATE_MS = 1100;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const ease = { duration: 260, easing: Easing.out(Easing.cubic) };

/**
 * Porta de entrada do app: entrar, criar conta ou explorar sem conta.
 *
 * Uma tela só, do celular ao computador: logo, o mascote e o formulário numa coluna.
 * No celular o formulário fica direto no fundo; em telas largas, num cartão no centro.
 * Visual limpo: a personalidade fica com o mascote, que acompanha o formulário — acena,
 * anota o e-mail, tampa os olhos na senha (e espia, com alerta, se ela ficar visível),
 * ajuda no erro e comemora.
 */
export default function LoginScreen() {
  const router = useRouter();
  const { c, e, reduceMotion } = useTheme();
  const glassy = useGlass();
  const insets = useSafeAreaInsets();
  const { desktop, wide, compact, height } = useLayout();
  const session = useSession((s) => s.session);
  const start = useSession((s) => s.start);
  const onboarded = useProfile((s) => s.onboarded);
  const guest = session?.kind === 'guest';

  const [mode, setMode] = useState<AuthMode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  /** A caixinha do cadastro: leu e aceita os Termos de Uso e a Política de Privacidade. */
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [focus, setFocus] = useState<Field | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<LoginStatus>('idle');
  const [greetName, setGreetName] = useState('');
  const [leaving, setLeaving] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [resetOpen, setResetOpen] = useState(false);
  /** Erro que não é de um campo (senha errada, sem conexão, muitas tentativas). */
  const [formError, setFormError] = useState<string | null>(null);
  /** A API pediu captcha (quem parece suspeito): a chave do widget e o token resolvido (vale uma vez). */
  const [captcha, setCaptcha] = useState<{ siteKey: string; round: number } | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  /** Primeira vez com Google: o token do Google e o que falta para criar a conta. */
  const [google, setGoogle] = useState<{ token: string; email: string } | null>(null);
  const [googleName, setGoogleName] = useState('');
  const [googleTerms, setGoogleTerms] = useState(false);
  const [googleErrors, setGoogleErrors] = useState<FieldErrors>({});
  const [googleBusy, setGoogleBusy] = useState(false);
  const sessionNotice = useSession((s) => s.notice);
  const nameRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (blurTimer.current) clearTimeout(blurTimer.current);
    },
    [],
  );

  // Com a sessão começada, segue para o onboarding (primeira vez) ou direto para o app.
  useEffect(() => {
    if (leaving && session) router.replace(onboarded ? '/' : '/onboarding');
  }, [leaving, session, onboarded, router]);

  // ── Tamanhos ────────────────────────────────────────────────────
  // Celular com o teclado aberto: o mascote encolhe, mas continua à vista.
  const collapse = focus !== null && !wide;
  /** Computador: painel da marca à esquerda e o formulário à direita. */
  const split = desktop;
  /** Tablet: o formulário num cartão no centro. */
  const card = wide && !desktop;
  const mascotFull = split ? (height < 760 ? 150 : 190) : compact || height < 700 ? 76 : 92;
  const mascotSmall = 60;
  const mascotH = useSharedValue(mascotFull);
  useEffect(() => {
    const to = collapse ? mascotSmall : mascotFull;
    mascotH.value = reduceMotion ? to : withTiming(to, ease);
  }, [collapse, mascotFull, reduceMotion, mascotH]);
  const mascotBox = useAnimatedStyle(() => ({ height: mascotH.value }));

  // ── Formulário ──────────────────────────────────────────────────
  const signup = mode === 'signup';
  const firstError = firstErrorField(mode, errors);
  const mood = loginMood({ mode, focus, showPassword, status, error: firstError ? errors[firstError] : formError, name: greetName });
  const problems = validateAuth(mode, { name, email, password });

  // Erro ao enviar: o formulário balança um pouco ("não foi dessa vez").
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const nudge = () => {
    if (reduceMotion) return;
    const step = (to: number, duration: number) => withTiming(to, { duration });
    shake.set(withSequence(step(-8, 50), step(8, 60), step(-5, 60), step(3, 60), step(0, 50)));
  };

  // Entre um campo e outro o foco "pisca"; o atraso evita o mascote trocar de pose à toa.
  const focusField = (f: Field) => {
    if (blurTimer.current) clearTimeout(blurTimer.current);
    setFocus(f);
  };
  const refFor = (f: Field) => (f === 'name' ? nameRef : f === 'email' ? emailRef : passwordRef);
  // Depois de perder o foco, pergunta aos campos qual está focado de verdade: o estado
  // se corrige sozinho mesmo se o navegador entregar os eventos fora de ordem.
  const blurField = () => {
    if (blurTimer.current) clearTimeout(blurTimer.current);
    blurTimer.current = setTimeout(() => {
      const fields: Field[] = ['name', 'email', 'password'];
      setFocus(fields.find((f) => refFor(f).current?.isFocused?.()) ?? null);
    }, 160);
  };

  const edit = (f: Field, set: (v: string) => void) => (value: string) => {
    set(value);
    if (formError) setFormError(null);
    if (errors[f]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[f];
        return next;
      });
    }
  };

  const switchMode = (m: AuthMode) => {
    setMode(m);
    setErrors({});
    setFormError(null);
  };

  const finish = (next: Session) => {
    const profile = useProfile.getState();
    if (next.kind === 'account' && next.name && !profile.nickname) profile.update({ nickname: next.name });
    start(next);
    setLeaving(true);
  };

  const submit = async () => {
    if (status !== 'idle') return;
    const found = validateAuth(mode, { name, email, password, acceptTerms });
    if (Object.keys(found).length) {
      setErrors(found);
      haptic.error();
      nudge();
      const f = firstErrorField(mode, found);
      if (f) refFor(f).current?.focus();
      return;
    }
    setErrors({});
    setFormError(null);
    useSession.getState().clearNotice();
    if (captcha && captchaSupported && !captchaToken) {
      // O widget ainda não terminou (ou expirou): sem o token, a API recusaria de novo.
      setFormError('Confirme que você não é um robô e tente de novo.');
      haptic.error();
      nudge();
      return;
    }
    setStatus('loading');
    Keyboard.dismiss();
    const token = captchaToken ?? undefined;
    const result = signup
      ? await auth.signUp({ name, email, password, acceptTerms, captchaToken: token })
      : await auth.signIn({ email, password, captchaToken: token });
    if (token) {
      // O token vale uma vez só: se ainda precisar, o widget começa de novo.
      setCaptchaToken(null);
      setCaptcha((now) => (now ? { ...now, round: now.round + 1 } : now));
    }
    if (!result.ok) {
      setStatus('idle');
      setErrors(result.errors);
      setFormError(result.message ?? null);
      if (result.captcha !== undefined) {
        setCaptcha((now) => ({ siteKey: result.captcha ?? '', round: (now?.round ?? 0) + 1 }));
        // No celular não há widget: fica só o aviso do Captcha (esperar ou usar o site).
        if (!captchaSupported) setFormError(null);
      }
      haptic.error();
      nudge();
      const f = firstErrorField(mode, result.errors);
      if (f) refFor(f).current?.focus();
      return;
    }
    await succeed(result.session);
  };

  const succeed = async (next: Session) => {
    haptic.success();
    setGreetName(next.kind === 'account' ? next.name : '');
    setStatus('success');
    await wait(CELEBRATE_MS);
    finish(next);
  };

  const googleFailed = (message: string) => {
    setFormError(message);
    haptic.error();
    nudge();
  };

  /** Token do Google recebido: entra, ou (primeira vez) abre o passo de criar a conta. */
  const onGoogleToken = async (token: string) => {
    if (status !== 'idle') return;
    setErrors({});
    setFormError(null);
    useSession.getState().clearNotice();
    setStatus('loading');
    const result = await auth.signInWithGoogle(token);
    if (result.ok) {
      await succeed(result.session);
      return;
    }
    setStatus('idle');
    if ('signup' in result) {
      setGoogle({ token, email: result.signup.email });
      setGoogleName(result.signup.name);
      setGoogleTerms(false);
      setGoogleErrors({});
      return;
    }
    googleFailed(result.message ?? 'Não deu para entrar com Google agora. Tente de novo.');
  };

  const createWithGoogle = async () => {
    if (!google || googleBusy) return;
    setGoogleBusy(true);
    const result = await auth.signInWithGoogle(google.token, { name: googleName, acceptTerms: googleTerms });
    setGoogleBusy(false);
    if (result.ok) {
      setGoogle(null);
      await succeed(result.session);
      return;
    }
    setGoogleErrors(result.errors);
    if (result.message) {
      setGoogle(null);
      googleFailed(result.message);
    } else {
      haptic.error();
    }
  };

  /** Os links dos Termos fecham o passo do Google (o token vale por 1 hora; é só tocar de novo). */
  const openLegal = (doc: 'terms' | 'privacy') => {
    setGoogle(null);
    router.push(doc === 'terms' ? '/legal/terms' : '/legal/privacy');
  };

  const continueAsGuest = () => {
    if (guest) {
      if (router.canGoBack()) router.back();
      else router.replace('/');
      return;
    }
    haptic.tap();
    finish(auth.guest());
  };

  const togglePassword = () => {
    setShowPassword(!showPassword);
    // No navegador o clique tira o foco do campo; devolvemos para o mascote continuar "na senha".
    focusField('password');
    passwordRef.current?.focus();
  };

  const sheets = (
    <>
        <Sheet visible={google !== null} onClose={() => setGoogle(null)} label="Criar conta com Google">
          <Text variant="title">Criar sua conta</Text>
          <Text variant="body" color="textMuted">
            {`Com a conta Google ${google?.email ?? ''}. Confira o nome e aceite os termos para continuar.`}
          </Text>
          <AuthField
            label="Como podemos te chamar?"
            icon={UserRound}
            value={googleName}
            onChangeText={(v) => {
              setGoogleName(v);
              if (googleErrors.name) setGoogleErrors(({ name: _done, ...rest }) => rest);
            }}
            error={googleErrors.name}
            maxLength={24}
            autoComplete="given-name"
            textContentType="givenName"
            testID="google-name"
          />
          <CheckRow
            checked={googleTerms}
            onChange={(v) => {
              setGoogleTerms(v);
              if (v && googleErrors.terms) setGoogleErrors(({ terms: _done, ...rest }) => rest);
            }}
            accessibilityLabel="Li e aceito os Termos de Uso e a Política de Privacidade"
            error={googleErrors.terms}
            testID="google-terms">
            {'Li e aceito os '}
            <InlineLink label="Termos de Uso" onPress={() => openLegal('terms')} />
            {' e a '}
            <InlineLink label="Política de Privacidade" onPress={() => openLegal('privacy')} />
            {', inclusive sobre como meus dados são usados.'}
          </CheckRow>
          <Button label="Criar minha conta" loading={googleBusy} onPress={createWithGoogle} testID="google-create" />
          <Button label="Cancelar" variant="outline" onPress={() => setGoogle(null)} glass={glassy} />
        </Sheet>

        <ResetSheet key={resetKey} visible={resetOpen} initialEmail={email} onClose={() => setResetOpen(false)} />
    </>
  );

  const flow = LinearTransition.duration(220);

  const eye = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
      onPress={togglePassword}
      hitSlop={6}
      testID="login-toggle-password"
      style={(s) => [styles.eye, (s.pressed || isHovered(s)) && { backgroundColor: c.surfaceMuted }]}>
      {showPassword ? <EyeOff size={20} color={c.textMuted} /> : <Eye size={20} color={c.textMuted} />}
    </Pressable>
  );

  const stage = (
    <Animated.View style={[styles.mascot, mascotBox]}>
      <LoginStage mood={mood} mascotSize={collapse ? mascotSmall : mascotFull} compact={collapse || compact} />
      <Confetti active={status === 'success'} radius={140} />
    </Animated.View>
  );

  const closeButton = guest ? (
    <IconButton
      icon={X}
      label="Fechar e continuar como visitante"
      onPress={continueAsGuest}
      testID="login-close"
    />
  ) : null;

  const form = (
    <Animated.View
      style={[
        styles.column,
        (card || split) && [styles.card, glassy ? glassy.raised : { backgroundColor: c.surface, borderColor: c.border, boxShadow: e.raised }],
        shakeStyle,
      ]}>
      {split ? null : stage}

      <Animated.View key={mode} entering={reduceMotion ? undefined : FadeIn.duration(220)} style={styles.heading}>
        <Text variant="title" accessibilityRole="header">
          {signup ? 'Crie sua conta' : guest ? 'Entre na sua conta' : 'Bem-vindo de volta'}
        </Text>
        <Text variant="callout" color="textMuted">
          {signup ? 'Leva um minuto, e o essencial é grátis para sempre.' : 'Entre para continuar sua trilha de onde parou.'}
        </Text>
      </Animated.View>


      {sessionNotice ? (
        <View
          style={[styles.notice, { backgroundColor: c.primarySoft, borderColor: c.border }]}
          accessibilityRole="alert"
          testID="login-session-notice">
          <Info size={16} color={c.primary} strokeWidth={2.4} />
          <Text variant="small" style={styles.flex}>
            {sessionNotice}
          </Text>
        </View>
      ) : null}

      <AuthTabs value={mode} onChange={switchMode} />

      <View style={styles.form}>
        {googleSignInEnabled() ? (
          <Animated.View layout={flow} style={styles.social}>
            <GoogleButton
              label={signup ? 'Criar conta com o Google' : 'Continuar com o Google'}
              onToken={onGoogleToken}
              onError={googleFailed}
              disabled={status !== 'idle'}
              testID="login-google"
            />
            <View style={styles.or}>
              <View style={[styles.line, { backgroundColor: c.border }]} />
              <Text variant="small" color="textSubtle">
                ou com e-mail
              </Text>
              <View style={[styles.line, { backgroundColor: c.border }]} />
            </View>
          </Animated.View>
        ) : null}

        {signup ? (
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(260)} layout={flow}>
            <AuthField
              label="Nome"
              icon={UserRound}
              inputRef={nameRef}
              value={name}
              onChangeText={edit('name', setName)}
              onFocus={() => focusField('name')}
              onBlur={blurField}
              error={errors.name}
              valid={name.trim() !== '' && !problems.name}
              placeholder="Como podemos te chamar"
              autoComplete="name"
              textContentType="nickname"
              returnKeyType="next"
              onSubmitEditing={() => emailRef.current?.focus()}
              maxLength={24}
              testID="login-name"
            />
          </Animated.View>
        ) : null}

        <Animated.View layout={flow}>
          <AuthField
            label="E-mail"
            icon={Mail}
            inputRef={emailRef}
            value={email}
            onChangeText={edit('email', setEmail)}
            onFocus={() => focusField('email')}
            onBlur={blurField}
            error={errors.email}
            valid={email.trim() !== '' && !emailError(email)}
            placeholder="voce@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            testID="login-email"
          />
        </Animated.View>

        <Animated.View layout={flow} style={styles.passwordGroup}>
          <AuthField
            label="Senha"
            icon={LockKeyhole}
            inputRef={passwordRef}
            value={password}
            onChangeText={edit('password', setPassword)}
            onFocus={() => focusField('password')}
            onBlur={blurField}
            error={errors.password}
            placeholder={signup ? 'Pelo menos 8 caracteres' : 'Sua senha'}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete={signup ? 'new-password' : 'current-password'}
            textContentType={signup ? 'newPassword' : 'password'}
            returnKeyType="go"
            onSubmitEditing={submit}
            trailing={eye}
            testID="login-password"
          />
          {signup && password ? <PasswordMeter strength={passwordStrength(password)} /> : null}
          {signup ? (
            <Text variant="small" color="textMuted">
              Tem até 12 anos? Crie a conta junto com um responsável.
            </Text>
          ) : (
            <View style={styles.forgot}>
              <TextLink
                label="Esqueci minha senha"
                onPress={() => {
                  setResetKey(resetKey + 1);
                  setResetOpen(true);
                }}
              />
            </View>
          )}
        </Animated.View>

        {signup ? (
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(260)} layout={flow}>
            <CheckRow
              checked={acceptTerms}
              onChange={(v) => {
                setAcceptTerms(v);
                if (v && errors.terms) setErrors(({ terms: _done, ...rest }) => rest);
              }}
              accessibilityLabel="Li e aceito os Termos de Uso e a Política de Privacidade"
              error={errors.terms}
              testID="login-terms">
              {'Li e aceito os '}
              <InlineLink label="Termos de Uso" onPress={() => router.push('/legal/terms')} testID="login-terms-link" />
              {' e a '}
              <InlineLink label="Política de Privacidade" onPress={() => router.push('/legal/privacy')} testID="login-privacy-link" />
              {', inclusive sobre como meus dados são usados.'}
            </CheckRow>
          </Animated.View>
        ) : null}

        <Animated.View layout={flow} style={styles.actions}>
          {captcha ? <Captcha key={captcha.round} siteKey={captcha.siteKey} onToken={setCaptchaToken} testID="login-captcha" /> : null}
          {formError ? (
            <Text variant="small" color="danger" accessibilityRole="alert" testID="login-form-error">
              {formError}
            </Text>
          ) : null}
          <Button
            label={signup ? 'Criar minha conta' : 'Entrar'}
            loading={status === 'loading'}
            disabled={status === 'success'}
            onPress={submit}
            testID="login-submit"
            style={glassy && status === 'idle' ? { boxShadow: `${glassy.accentGloss}, ${e.accent}` } : undefined}
          />
          <View style={[styles.divider, { backgroundColor: c.border }]} />
          <Button
            label={guest ? 'Voltar sem entrar' : 'Explorar sem conta'}
            variant="quiet"
            compact
            icon={ArrowRight}
            onPress={continueAsGuest}
            glass={glassy}
            disabled={status !== 'idle'}
            style={styles.guest}
            block={false}
            testID="login-guest"
          />
        </Animated.View>
      </View>
    </Animated.View>
  );

  const entry = (
    // A entrada e o "balançar" (senha errada) mexem no transform: cada um no seu bloco.
    <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(380)} style={styles.entry}>
      {form}
    </Animated.View>
  );

  if (split) {
    // Computador: painel da marca (com o mascote, que acompanha o formulário) e o formulário.
    return (
      <KeyboardAvoidingView style={[styles.flex, styles.split, { backgroundColor: c.bg }]} testID="login">
        <View style={[styles.brand, { backgroundColor: c.bg, borderRightColor: c.border }]}>
          <KivoLogo height={30} />
          <View style={styles.brandStage}>{stage}</View>
          <View style={styles.brandCopy}>
            <Text variant="display">
              Tecnologia se aprende fazendo.
            </Text>
            <Text variant="body" color="textMuted">
              Aulas curtas, jogos e desafios para sair do zero e chegar aonde você quiser.
            </Text>
            <View style={styles.perks}>
              {perks.map((p) => (
                <Perk key={p.label} icon={p.icon} label={p.label} />
              ))}
            </View>
          </View>
        </View>
        <View style={styles.flex}>
          <View style={styles.splitTop}>{closeButton}</View>
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[styles.scroll, styles.scrollCentered]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {entry}
          </ScrollView>
        </View>
        {sheets}
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: c.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      testID="login">
      {/* Topo fixo: o logo fica à vista enquanto o formulário rola. */}
      <View style={[styles.top, { paddingTop: insets.top + space.sm }]}>
        <View style={[styles.topBar, card && styles.topBarWide]}>
          <KivoLogo height={26} />
          {closeButton}
        </View>
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.scroll, card && styles.scrollCentered, { paddingBottom: Math.max(insets.bottom, space.xl) + space.lg }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {entry}
      </ScrollView>
      {sheets}
    </KeyboardAvoidingView>
  );
}

/** O que o app oferece, no painel da marca (computador). Fatos do produto, sem números que envelhecem. */
const perks: { icon: LucideIcon; label: string }[] = [
  { icon: BookOpen, label: 'Aulas de poucos minutos, no seu ritmo' },
  { icon: Gamepad2, label: 'Mini-jogos e desafios para praticar' },
  { icon: Route, label: 'Roadmaps para dezenas de profissões' },
  { icon: Gift, label: 'O essencial é grátis, para sempre' },
];

function Perk({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  const glassy = useGlass();
  const { c } = useTheme();
  return (
    <View style={styles.perk}>
      <View style={[styles.perkIcon, glassy ? glassy.panel : { backgroundColor: c.surfaceMuted, borderColor: c.border }]}>
        <Icon size={18} color={c.accent} strokeWidth={2.2} />
      </View>
      <Text variant="callout" style={styles.flex}>
        {label}
      </Text>
    </View>
  );
}

/** Redefinir senha: no protótipo explica o fluxo sem fingir que um e-mail foi enviado. */
function ResetSheet({ visible, initialEmail, onClose }: { visible: boolean; initialEmail: string; onClose: () => void }) {
  const [value, setValue] = useState(initialEmail);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'done'>('idle');

  const send = async () => {
    const e = emailError(value);
    if (e) {
      setError(e);
      return;
    }
    setState('loading');
    await auth.requestPasswordReset(value);
    setState('done');
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      label="Redefinir senha"
      footer={
        state === 'done' ? (
          <Button label="Entendi" onPress={onClose} testID="reset-close" />
        ) : (
          <Button label="Enviar link" loading={state === 'loading'} onPress={send} testID="reset-send" />
        )
      }>
      <Text variant="title">Esqueceu a senha?</Text>
      <Text variant="body" color="textMuted">
        Digite o e-mail da sua conta. No app final, você recebe um link para criar uma senha nova.
      </Text>
      <AuthField
        label="E-mail"
        icon={Mail}
        value={value}
        onChangeText={(v) => {
          setValue(v);
          setError(null);
        }}
        error={error}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        testID="reset-email"
      />
      {state === 'done' ? (
        <MascotTip
          face="wink"
          text={
            apiEnabled()
              ? 'Ainda não dá para redefinir a senha pelo app: o envio de e-mails da Kivo Lab **ainda não está ativo**, então nenhum e-mail foi enviado.'
              : 'Pronto! Neste protótipo **nenhum e-mail é enviado**: as contas chegam junto com o servidor da Kivo Lab.'
          }
          testID="reset-done"
        />
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { paddingHorizontal: gutter },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 52 },
  topBarWide: { paddingHorizontal: space.lg },
  scroll: { flexGrow: 1, paddingHorizontal: gutter, paddingTop: space.sm, alignItems: 'center' },
  scrollCentered: { justifyContent: 'center', paddingVertical: space['3xl'] },
  entry: { width: '100%', alignItems: 'center' },
  column: { width: '100%', maxWidth: 400, gap: space.xl },
  card: { maxWidth: 460, borderWidth: 1, borderRadius: radius.xl, padding: space['3xl'] },
  split: { flexDirection: 'row' },
  perks: { gap: space.md, marginTop: space.lg },
  perk: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  perkIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  brand: { width: '42%', maxWidth: 560, padding: space['4xl'], justifyContent: 'space-between', borderRightWidth: StyleSheet.hairlineWidth },
  brandStage: { flex: 1, justifyContent: 'center', paddingVertical: space['2xl'] },
  brandCopy: { gap: space.md, maxWidth: 420 },
  splitTop: { minHeight: 64, paddingHorizontal: space.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' },
  mascot: { justifyContent: 'center' },
  heading: { gap: space.xs + 2 },
  form: { gap: space.lg },
  social: { gap: space.lg },
  passwordGroup: { gap: space.sm },
  eye: { width: 44, height: 44, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  forgot: { alignItems: 'flex-end' },
  actions: { gap: space.md, marginTop: space.xs },
  or: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  divider: { height: StyleSheet.hairlineWidth, marginTop: space.xs },
  guest: { alignSelf: 'center' },
  notice: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.md, borderWidth: 1 },
});
