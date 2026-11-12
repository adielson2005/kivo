import { useRouter } from 'expo-router';
import { ArrowRight, Compass, Eye, EyeOff, Info, LockKeyhole, Mail, Sparkles, UserRound, X } from 'lucide-react-native';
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
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { AuthField } from '@/components/auth/AuthField';
import { AuthTabs } from '@/components/auth/AuthTabs';
import { AURORA_BASE } from '@/components/auth/Aurora';
import { Confetti } from '@/components/auth/Confetti';
import { type Feature, FeaturePills } from '@/components/auth/FeaturePills';
import { GlowButton } from '@/components/auth/GlowButton';
import { LoginBackdrop, usePointer } from '@/components/auth/LoginBackdrop';
import { LoginStage } from '@/components/auth/LoginStage';
import { PasswordMeter } from '@/components/auth/PasswordMeter';
import { RotatingTagline } from '@/components/auth/RotatingWord';
import { KivoTile, KivoWordmark } from '@/components/brand/Logo';
import { MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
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
import { apiEnabled } from '@/services/config';
import { useProfile } from '@/store/profile';
import { type Session, useSession } from '@/store/session';
import { useTheme } from '@/theme/ThemeProvider';
import { gutter, palette, radius, space } from '@/theme/tokens';

/** Tempo da comemoração do mascote antes de entrar no app. */
const CELEBRATE_MS = 1100;
/** Quanto tempo o mascote fica explicando a pílula tocada. */
const TIP_MS = 6000;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const ease = { duration: 280, easing: Easing.out(Easing.cubic) };

/**
 * Porta de entrada do app: entrar, criar conta ou explorar sem conta.
 *
 * Uma tela só, do celular ao computador: a aurora da marca ocupa tudo, o mascote fica
 * no palco e o formulário num cartão logo abaixo. O que muda com o tamanho é a escala —
 * e, no computador, as pílulas de destaque flutuam nas laterais e o fundo acompanha o mouse.
 *
 * O mascote acompanha o formulário — acena, anota o e-mail, tampa os olhos na senha (e
 * espia, com alerta, se a senha ficar visível), ajuda no erro, explica os destaques
 * tocados e comemora com confete.
 */
export default function LoginScreen() {
  const router = useRouter();
  const { c, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const { desktop, wide, compact, width, height } = useLayout();
  const session = useSession((s) => s.session);
  const start = useSession((s) => s.start);
  const onboarded = useProfile((s) => s.onboarded);
  const guest = session?.kind === 'guest';

  const [mode, setMode] = useState<AuthMode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focus, setFocus] = useState<Field | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<LoginStatus>('idle');
  const [greetName, setGreetName] = useState('');
  const [leaving, setLeaving] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [resetOpen, setResetOpen] = useState(false);
  const [tip, setTip] = useState<Feature | null>(null);
  /** Erro que não é de um campo (senha errada, sem conexão, muitas tentativas). */
  const [formError, setFormError] = useState<string | null>(null);
  const sessionNotice = useSession((s) => s.notice);
  const nameRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tipTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointer = usePointer();

  useEffect(
    () => () => {
      if (blurTimer.current) clearTimeout(blurTimer.current);
      if (tipTimer.current) clearTimeout(tipTimer.current);
    },
    [],
  );

  // Com a sessão começada, segue para o onboarding (primeira vez) ou direto para o app.
  useEffect(() => {
    if (leaving && session) router.replace(onboarded ? '/' : '/onboarding');
  }, [leaving, session, onboarded, router]);

  // ── Tamanhos: a mesma tela, em escala ───────────────────────────
  const typing = focus !== null;
  // No celular, com o teclado aberto, o palco encolhe (o mascote continua à vista) e o lema sai.
  const collapse = typing && !desktop;
  const mascotSize = desktop ? clamp(height * 0.15, 104, 150) : compact ? 104 : clamp(width * 0.32, 112, 140);
  const fullStage = desktop ? Math.round(mascotSize * 1.32) : compact ? 168 : clamp(height * 0.25, 184, 228);
  const smallStage = compact ? 108 : 128;
  // Computador: o lema vai para a barra do topo (sobra altura para o cartão inteiro caber).
  const showTagline = !desktop && height >= 600;
  const taglineSize = desktop ? clamp(width * 0.022, 26, 34) : compact ? 20 : 23;
  const taglineHeight = showTagline ? Math.round(taglineSize * 1.18 * (width < 400 ? 2 : 1)) + space.sm : 0;
  const column = Math.min(width - gutter * 2, desktop ? 460 : 480);
  const sideZone = (width - column) / 2;
  const sidePills = desktop && sideZone >= 240;

  const stageH = useSharedValue(fullStage);
  const tagH = useSharedValue(taglineHeight);
  useEffect(() => {
    const stage = collapse ? smallStage : fullStage;
    const tag = collapse ? 0 : taglineHeight;
    stageH.value = reduceMotion ? stage : withTiming(stage, ease);
    tagH.value = reduceMotion ? tag : withTiming(tag, ease);
  }, [collapse, fullStage, smallStage, taglineHeight, reduceMotion, stageH, tagH]);
  const stageStyle = useAnimatedStyle(() => ({ height: stageH.value }));
  const tagStyle = useAnimatedStyle(() => ({ height: tagH.value, opacity: taglineHeight ? tagH.value / taglineHeight : 0 }));
  // Paralaxe: o palco mexe um pouco menos que o fundo (profundidade).
  const near = useAnimatedStyle(() => ({ transform: [{ translateX: pointer.x.value * 8 }, { translateY: pointer.y.value * 5 }] }));

  // ── Formulário ──────────────────────────────────────────────────
  const signup = mode === 'signup';
  const firstError = firstErrorField(mode, errors);
  const mood = loginMood({
    mode,
    focus,
    showPassword,
    status,
    error: firstError ? errors[firstError] : formError,
    name: greetName,
    tip: tip?.tip,
  });

  // Quanto do formulário já está pronto: a barrinha no topo do cartão enche.
  const problems = validateAuth(mode, { name, email, password });
  const required: Field[] = signup ? ['name', 'email', 'password'] : ['email', 'password'];
  const ready = required.filter((f) => !problems[f]).length / required.length;
  const progress = useSharedValue(ready);
  useEffect(() => {
    progress.value = reduceMotion ? ready : withTiming(ready, { duration: 420, easing: Easing.out(Easing.cubic) });
  }, [ready, reduceMotion, progress]);
  const bar = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  // Erro ao enviar: o cartão balança um pouco ("não foi dessa vez").
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const nudgeCard = () => {
    if (reduceMotion) return;
    const step = (to: number, duration: number) => withTiming(to, { duration });
    shake.set(withSequence(step(-9, 50), step(9, 60), step(-6, 60), step(4, 60), step(0, 50)));
  };

  // Entre um campo e outro o foco "pisca"; o atraso evita o mascote trocar de pose à toa.
  const focusField = (f: Field) => {
    if (blurTimer.current) clearTimeout(blurTimer.current);
    setFocus(f);
    setTip(null);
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

  const pickFeature = (f: Feature) => {
    if (tipTimer.current) clearTimeout(tipTimer.current);
    setTip(f);
    tipTimer.current = setTimeout(() => setTip(null), TIP_MS);
  };

  const finish = (next: Session) => {
    const profile = useProfile.getState();
    if (next.kind === 'account' && next.name && !profile.nickname) profile.update({ nickname: next.name });
    start(next);
    setLeaving(true);
  };

  const submit = async () => {
    if (status !== 'idle') return;
    setTip(null);
    const found = validateAuth(mode, { name, email, password });
    if (Object.keys(found).length) {
      setErrors(found);
      haptic.error();
      nudgeCard();
      const f = firstErrorField(mode, found);
      if (f) refFor(f).current?.focus();
      return;
    }
    setErrors({});
    setFormError(null);
    useSession.getState().clearNotice();
    setStatus('loading');
    Keyboard.dismiss();
    const result = signup ? await auth.signUp({ name, email, password }) : await auth.signIn({ email, password });
    if (!result.ok) {
      setStatus('idle');
      setErrors(result.errors);
      setFormError(result.message ?? null);
      haptic.error();
      nudgeCard();
      const f = firstErrorField(mode, result.errors);
      if (f) refFor(f).current?.focus();
      return;
    }
    haptic.success();
    setGreetName(result.session.kind === 'account' ? result.session.name : '');
    setStatus('success');
    await wait(CELEBRATE_MS);
    finish(result.session);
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

  /** Entrada em sequência: cada bloco do formulário chega um pouco depois do anterior. */
  const reveal = (i: number) => FadeInDown.delay(260 + i * 70).duration(420);
  const flow = LinearTransition.duration(260);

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

  const form = (
    <View style={[styles.form, desktop || height < 700 ? styles.formTight : null]}>
      {sessionNotice ? (
        <View
          style={[styles.notice, { backgroundColor: c.primarySoft, borderColor: c.border }]}
          accessibilityRole="alert"
          testID="login-session-notice">
          <View style={[styles.noticeIcon, { backgroundColor: c.surface }]}>
            <Info size={14} color={c.primary} strokeWidth={2.4} />
          </View>
          <Text variant="small" style={styles.flex}>
            {sessionNotice}
          </Text>
        </View>
      ) : null}
      <Animated.View entering={reveal(0)}>
        <AuthTabs value={mode} onChange={switchMode} />
      </Animated.View>

      <Animated.View entering={reveal(1)} layout={flow} style={styles.heading}>
        <View style={[styles.journeyBadge, { backgroundColor: c.accentSoft }]}>
          <Sparkles size={14} color={c.accent} strokeWidth={2.5} />
          <Text variant="caption" color={c.accent}>
            SUA JORNADA COMEÇA AQUI
          </Text>
        </View>
        {/* Trocar de aba troca o título com uma transição curta. */}
        <Animated.View key={mode} entering={FadeInDown.duration(300)} style={styles.heading}>
          <Text variant="title" style={desktop ? styles.titleBig : null} accessibilityRole="header">
            {signup ? 'Comece sua jornada' : guest ? 'Entre na sua conta' : 'Bem-vindo de volta'}
            <Text variant="title" style={desktop ? styles.titleBig : null} color="accent">
              .
            </Text>
          </Text>
          <Text variant="callout" color="textMuted">
            {signup ? 'Seu próximo projeto começa aqui. Criar sua conta é rapidinho.' : 'Que bom ter você de volta! Bora descobrir e criar algo novo?'}
          </Text>
        </Animated.View>
      </Animated.View>

      {signup ? (
        <Animated.View entering={FadeInDown.duration(320)} layout={flow}>
          <AuthField
            label="Como podemos te chamar?"
            icon={UserRound}
            inputRef={nameRef}
            value={name}
            onChangeText={edit('name', setName)}
            onFocus={() => focusField('name')}
            onBlur={blurField}
            error={errors.name}
            valid={name.trim() !== '' && !problems.name}
            placeholder="Seu nome ou apelido"
            autoComplete="name"
            textContentType="nickname"
            returnKeyType="next"
            onSubmitEditing={() => emailRef.current?.focus()}
            maxLength={24}
            testID="login-name"
          />
        </Animated.View>
      ) : null}

      <Animated.View entering={reveal(2)} layout={flow}>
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

      <Animated.View entering={reveal(3)} layout={flow} style={styles.passwordGroup}>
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
        {signup && password ? (
          <Animated.View entering={FadeIn.duration(240)}>
            <PasswordMeter strength={passwordStrength(password)} />
          </Animated.View>
        ) : null}
        {signup ? (
          <Text variant="small" color="textMuted">
            Tem menos de 13 anos? Crie a conta junto com um responsável.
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

      <Animated.View entering={reveal(4)} layout={flow} style={styles.submit}>
        {formError ? (
          <Text variant="small" color="danger" accessibilityRole="alert" testID="login-form-error">
            {formError}
          </Text>
        ) : null}
        <GlowButton
          label={signup ? 'Criar conta grátis' : 'Entrar'}
          icon={ArrowRight}
          loading={status === 'loading'}
          disabled={status === 'success'}
          onPress={submit}
          testID="login-submit"
        />
      </Animated.View>

      <Animated.View entering={reveal(5)} layout={flow} style={styles.or}>
        <View style={[styles.line, { backgroundColor: c.border }]} />
        <Text variant="small" color="textSubtle">
          ou
        </Text>
        <View style={[styles.line, { backgroundColor: c.border }]} />
      </Animated.View>

      <Animated.View entering={reveal(6)} layout={flow}>
        <Button
          label={guest ? 'Voltar sem entrar' : 'Explorar sem conta'}
          variant="outline"
          leadingIcon={Compass}
          onPress={continueAsGuest}
          disabled={status !== 'idle'}
          testID="login-guest"
        />
      </Animated.View>
    </View>
  );

  const sideSpots = sidePills
    ? [
        { left: sideZone * 0.5 - 120, top: height * 0.34 },
        { left: sideZone * 0.5 - 70, top: height * 0.6 },
        { left: width - sideZone * 0.5 - 70, top: height * 0.38 },
        { left: width - sideZone * 0.5 - 110, top: height * 0.66 },
      ]
    : undefined;

  return (
    <View
      style={[styles.root, { backgroundColor: AURORA_BASE }]}
      testID="login"
      // Computador: o fundo e o palco acompanham o mouse.
      onPointerMove={
        desktop && !reduceMotion
          ? (e) => pointer.move((e.nativeEvent.pageX / width) * 2 - 1, (e.nativeEvent.pageY / height) * 2 - 1)
          : undefined
      }>
      <LoginBackdrop pointer={pointer} />

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.top, { paddingTop: insets.top + space.sm }]}>
          <Animated.View entering={FadeIn.duration(500)} style={[styles.topBar, desktop && styles.topBarDesk]}>
            <View style={styles.brand} accessible accessibilityRole="header" accessibilityLabel="Kivo Lab">
              <KivoTile size={desktop ? 40 : 34} bg={palette.navy700} />
              <KivoWordmark height={desktop ? 28 : 24} ink={palette.ivory100} />
            </View>
            {desktop && width >= 1180 ? (
              <View style={styles.deskTagline} pointerEvents="none">
                <Animated.View entering={FadeInDown.delay(150).duration(520)}>
                  <RotatingTagline size={taglineSize} />
                </Animated.View>
              </View>
            ) : null}
            {guest ? (
              <IconButton icon={X} label="Fechar e continuar como visitante" tone="hero" onPress={continueAsGuest} testID="login-close" />
            ) : null}
          </Animated.View>

          {showTagline ? (
            <Animated.View style={[styles.tagline, tagStyle]}>
              <Animated.View entering={FadeInDown.delay(150).duration(520)}>
                <RotatingTagline size={taglineSize} />
              </Animated.View>
            </Animated.View>
          ) : null}

          <Animated.View style={[styles.stageBox, stageStyle, near]}>
            <LoginStage
              mood={mood}
              mascotSize={collapse ? Math.min(92, width * 0.24) : mascotSize}
              compact={collapse || compact || (!desktop && height < 700)}
            />
            <Confetti active={status === 'success'} radius={mascotSize * 1.5} />
          </Animated.View>
        </View>

        <View style={styles.flex}>
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[styles.scroll, { paddingBottom: Math.max(insets.bottom, space.xl) + space.lg }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={[styles.column, { width: column }]}>
              <Animated.View
                entering={FadeInDown.delay(140).duration(560)}
                style={[styles.card, wide && styles.cardWide, { backgroundColor: c.surface, borderColor: c.border }, shakeStyle]}>
                {/* Barrinha de progresso: enche conforme os campos ficam prontos. */}
                <View style={[styles.track, { backgroundColor: c.track }]} accessible accessibilityLabel={`Formulário ${Math.round(ready * 100)}% preenchido`}>
                  <Animated.View style={[styles.fill, bar]}>
                    <Svg width="100%" height="100%">
                      <Defs>
                        <LinearGradient id="login-progress" x1="0" y1="0" x2="1" y2="0">
                          <Stop offset="0" stopColor={palette.blue500} />
                          <Stop offset="1" stopColor={palette.orange500} />
                        </LinearGradient>
                      </Defs>
                      <Rect width="100%" height="100%" fill="url(#login-progress)" />
                    </Svg>
                  </Animated.View>
                </View>
                {form}
              </Animated.View>

              {sidePills ? null : (
                <Animated.View entering={FadeInDown.delay(600).duration(500)} style={styles.pills}>
                  <Text variant="caption" color={c.onHeroMuted} align="center">
                    Toque para o Kivo te contar mais
                  </Text>
                  <FeaturePills onPick={pickFeature} active={tip?.id} />
                </Animated.View>
              )}
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>

      {/* Computador: as pílulas flutuam nas laterais, fora do caminho do formulário. */}
      {sideSpots ? (
        <Animated.View style={[StyleSheet.absoluteFill, near]} pointerEvents="box-none">
          <FeaturePills onPick={pickFeature} active={tip?.id} spots={sideSpots} />
        </Animated.View>
      ) : null}

      <ResetSheet key={resetKey} visible={resetOpen} initialEmail={email} onClose={() => setResetOpen(false)} />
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
  root: { flex: 1, overflow: 'hidden' },
  top: { zIndex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: gutter, minHeight: 48 },
  topBarDesk: { paddingHorizontal: space['3xl'], minHeight: 64 },
  deskTagline: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  tagline: { overflow: 'hidden', justifyContent: 'center', paddingHorizontal: gutter },
  stageBox: { minWidth: 0 },
  scroll: { flexGrow: 1, alignItems: 'center', paddingTop: space.sm },
  column: { gap: space['2xl'] },
  card: {
    width: '100%',
    borderRadius: radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
    padding: space.xl,
    paddingTop: space.xl + 4,
    boxShadow: '0px 30px 70px rgba(2, 6, 20, 0.55), 0px 0px 0px 1px rgba(255, 255, 255, 0.06)',
  },
  cardWide: { padding: space['3xl'] - 4, paddingTop: space['3xl'] },
  track: { position: 'absolute', left: 0, right: 0, top: 0, height: 4 },
  fill: { height: '100%', borderTopRightRadius: 2, borderBottomRightRadius: 2, overflow: 'hidden' },
  pills: { gap: space.md },
  form: { gap: space.lg },
  formTight: { gap: space.md },
  heading: { gap: space.sm },
  titleBig: { fontSize: 30, lineHeight: 36 },
  journeyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.xs,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.full,
  },
  passwordGroup: { gap: space.sm },
  eye: { width: 44, height: 44, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  forgot: { alignItems: 'flex-end' },
  or: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  submit: { gap: space.sm },
  notice: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md, borderWidth: 1 },
  noticeIcon: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
