import { useRouter } from 'expo-router';
import { ArrowRight, Compass, Eye, EyeOff, Info, LockKeyhole, Mail, ShieldCheck, Sparkles, UserRound, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, type TextInputInstance, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';

import { AuthField } from '@/components/auth/AuthField';
import { AuthTabs } from '@/components/auth/AuthTabs';
import { Aurora, AURORA_BASE } from '@/components/auth/Aurora';
import { GlowButton } from '@/components/auth/GlowButton';
import { LoginStage } from '@/components/auth/LoginStage';
import { PasswordMeter } from '@/components/auth/PasswordMeter';
import { KivoTile, KivoWordmark } from '@/components/brand/Logo';
import { MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { TextLink } from '@/components/ui/Section';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { games } from '@/content/games';
import { assessmentList } from '@/content/lessons';
import { professions } from '@/content/professions';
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
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const facts = [
  { n: String(professions.length), label: 'carreiras com roadmap' },
  { n: String(games.filter((g) => g.status === 'available').length), label: 'mini-jogos' },
  { n: String(assessmentList.length), label: 'provas sem tempo' },
];

/**
 * Porta de entrada do app: entrar, criar conta ou explorar sem conta.
 * O mascote acompanha o formulário — acena, anota o e-mail, tampa os olhos na
 * senha (e espia, com alerta, se a senha ficar visível), ajuda no erro e comemora.
 * Sem servidor ainda: a conta é local e a senha nunca é guardada (ver services/auth.ts).
 */
export default function LoginScreen() {
  const router = useRouter();
  const { c, reduceMotion } = useTheme();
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
  const sessionNotice = useSession((s) => s.notice);
  const remote = apiEnabled();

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

  // Celular: com um campo em foco (teclado aberto), o palco encolhe — o mascote continua à vista.
  const typing = focus !== null;
  const fullStage = compact ? 214 : Math.min(272, Math.max(228, height * 0.31));
  const smallStage = 150;
  const stageH = useSharedValue(fullStage);
  useEffect(() => {
    const target = typing ? smallStage : fullStage;
    stageH.value = reduceMotion ? target : withTiming(target, { duration: 260, easing: Easing.out(Easing.cubic) });
  }, [typing, fullStage, reduceMotion, stageH]);
  const stageStyle = useAnimatedStyle(() => ({ height: stageH.value }));

  const signup = mode === 'signup';
  const firstError = firstErrorField(mode, errors);
  const mood = loginMood({ mode, focus, showPassword, status, error: firstError ? errors[firstError] : formError, name: greetName });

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
    const found = validateAuth(mode, { name, email, password });
    if (Object.keys(found).length) {
      setErrors(found);
      haptic.error();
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
  const reveal = (i: number) => FadeInDown.delay(200 + i * 70).duration(420);

  const brand = (
    <View style={styles.brand} accessible accessibilityRole="header" accessibilityLabel="Kivo Lab">
      <KivoTile size={desktop ? 40 : 34} bg={palette.navy700} />
      <KivoWordmark height={desktop ? 28 : 24} ink={palette.ivory100} />
    </View>
  );

  const close = guest ? (
    <IconButton icon={X} label="Fechar e continuar como visitante" tone="hero" onPress={continueAsGuest} testID="login-close" />
  ) : null;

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
    <View style={styles.form}>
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

      <Animated.View entering={reveal(1)} style={styles.heading}>
        {/* O ponto final laranja é o mesmo ponto da marca (o pingo do i do logo). */}
        <Text variant={desktop ? 'display' : 'title'} accessibilityRole="header">
          {signup ? 'Comece sua jornada' : guest ? 'Entre na sua conta' : 'Bem-vindo de volta'}
          <Text variant={desktop ? 'display' : 'title'} color="accent">
            .
          </Text>
        </Text>
        <Text variant="callout" color="textMuted">
          {signup ? 'O essencial é grátis para sempre. Leva menos de um minuto.' : 'Seu caminho, suas conquistas e sua revisão te esperam.'}
        </Text>
      </Animated.View>

      {signup ? (
        <Animated.View entering={FadeInDown.duration(320)}>
          <AuthField
            label="Como podemos te chamar?"
            icon={UserRound}
            inputRef={nameRef}
            value={name}
            onChangeText={edit('name', setName)}
            onFocus={() => focusField('name')}
            onBlur={blurField}
            error={errors.name}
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

      <Animated.View entering={reveal(2)}>
        <AuthField
          label="E-mail"
          icon={Mail}
          inputRef={emailRef}
          value={email}
          onChangeText={edit('email', setEmail)}
          onFocus={() => focusField('email')}
          onBlur={blurField}
          error={errors.email}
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

      <Animated.View entering={reveal(3)} style={styles.passwordGroup}>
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

      <Animated.View entering={reveal(4)} style={styles.submit}>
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

      <Animated.View entering={reveal(5)} style={styles.or}>
        <View style={[styles.line, { backgroundColor: c.border }]} />
        <Text variant="small" color="textSubtle">
          ou
        </Text>
        <View style={[styles.line, { backgroundColor: c.border }]} />
      </Animated.View>

      <Animated.View entering={reveal(6)} style={styles.guestBlock}>
        <Button
          label={guest ? 'Voltar sem entrar' : 'Explorar sem conta'}
          variant="outline"
          leadingIcon={Compass}
          onPress={continueAsGuest}
          disabled={status !== 'idle'}
          testID="login-guest"
        />
        {!guest ? (
          <Text variant="small" color="textSubtle" align="center">
            Sem conta, seu progresso fica salvo neste aparelho.
          </Text>
        ) : null}
      </Animated.View>

      <Animated.View
        entering={reveal(7)}
        style={[styles.notice, { backgroundColor: c.surfaceMuted, borderColor: c.border }]}
        testID={remote ? 'login-secure-notice' : 'login-prototype-notice'}>
        <View style={[styles.noticeIcon, { backgroundColor: c.successSoft }]}>
          <ShieldCheck size={14} color={c.success} strokeWidth={2.4} />
        </View>
        <Text variant="small" color="textMuted" style={styles.flex}>
          {remote
            ? 'A senha fica protegida no servidor e nunca é guardada neste aparelho. Seu progresso fica salvo na sua conta.'
            : 'Protótipo: ainda não há servidor. A conta fica só neste aparelho e a senha não é guardada.'}
        </Text>
      </Animated.View>
    </View>
  );

  const resetSheet = (
    <ResetSheet key={resetKey} visible={resetOpen} initialEmail={email} onClose={() => setResetOpen(false)} />
  );

  if (desktop) {
    return (
      <View style={[styles.split, { backgroundColor: c.bg }]} testID="login">
        <View style={styles.side}>
          <Aurora />
          <Animated.View entering={FadeIn.duration(500)} style={styles.heroTop}>
            {brand}
            {close}
          </Animated.View>
          <View style={styles.sideStage}>
            <LoginStage mood={mood} mascotSize={250} height={Math.min(520, Math.max(400, height * 0.56))} />
          </View>
          <Animated.View entering={FadeInDown.delay(300).duration(600)} style={styles.pitch}>
            <View style={styles.badge}>
              <Sparkles size={14} color={palette.orange400} strokeWidth={2.4} />
              <Text variant="caption" color={palette.ivory100}>
                Grátis no essencial, para sempre
              </Text>
            </View>
            <Text variant="display" color={c.onHero}>
              Tecnologia se aprende fazendo
              <Text variant="display" color="accent">
                .
              </Text>
            </Text>
            <Text variant="body" color={c.onHeroMuted} style={styles.pitchBody}>
              Aulas curtas, mini-jogos e provas sem tempo, com um mascote que te acompanha em cada passo.
            </Text>
            <View style={styles.facts}>
              {facts.map((f) => (
                <View key={f.label} style={styles.fact}>
                  <Text variant="stat" color={c.onHero}>
                    {f.n}
                  </Text>
                  <Text variant="small" color={c.onHeroMuted}>
                    {f.label}
                  </Text>
                </View>
              ))}
            </View>
          </Animated.View>
        </View>
        <View style={styles.formSide}>
          <FormBackdrop />
          <ScrollView style={styles.flex} contentContainerStyle={styles.deskForm} keyboardShouldPersistTaps="handled">
            <Animated.View entering={FadeInDown.delay(150).duration(520)} style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
              {form}
            </Animated.View>
          </ScrollView>
        </View>
        {resetSheet}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={[styles.flex, { backgroundColor: AURORA_BASE }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined} testID="login">
      {/* Palco fixo no topo: só o formulário rola, então o mascote nunca some. */}
      <View style={[styles.hero, { paddingTop: insets.top + space.sm }]}>
        <Aurora />
        <Animated.View entering={FadeIn.duration(500)} style={[styles.heroTop, wide && styles.narrow]}>
          {brand}
          {close}
        </Animated.View>
        <Animated.View style={[styles.stageBox, stageStyle]}>
          <LoginStage mood={mood} mascotSize={typing ? 96 : compact ? 116 : 140} compact={typing || compact} />
        </Animated.View>
      </View>
      <ScrollView style={[styles.flex, styles.overlap]} contentContainerStyle={styles.grow} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Animated.View
          entering={FadeInDown.delay(120).duration(520)}
          style={[styles.sheet, { backgroundColor: c.bg, paddingBottom: Math.max(insets.bottom, space.xl) }]}>
          <View style={[styles.grabber, { backgroundColor: c.borderStrong }]} />
          <View style={[styles.formMobile, wide && styles.narrow]}>{form}</View>
        </Animated.View>
      </ScrollView>
      {resetSheet}
    </KeyboardAvoidingView>
  );
}

/** Fundo do lado do formulário (desktop): pontos discretos e duas luzes suaves, azul e laranja. */
function FormBackdrop() {
  const { c } = useTheme();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="form-dots" width={22} height={22} patternUnits="userSpaceOnUse">
            <Circle cx={2} cy={2} r={1} fill={c.textSubtle} opacity={0.18} />
          </Pattern>
          <RadialGradient id="form-blue" cx="100%" cy="0%" r="70%">
            <Stop offset="0" stopColor={palette.blue500} stopOpacity={0.12} />
            <Stop offset="1" stopColor={palette.blue500} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="form-orange" cx="0%" cy="100%" r="60%">
            <Stop offset="0" stopColor={palette.orange500} stopOpacity={0.1} />
            <Stop offset="1" stopColor={palette.orange500} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#form-dots)" />
        <Rect width="100%" height="100%" fill="url(#form-blue)" />
        <Rect width="100%" height="100%" fill="url(#form-orange)" />
      </Svg>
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
  grow: { flexGrow: 1 },
  narrow: { width: '100%', maxWidth: 480, alignSelf: 'center' },
  hero: { paddingBottom: space['2xl'], overflow: 'hidden', backgroundColor: AURORA_BASE },
  stageBox: { overflow: 'hidden' },
  overlap: { marginTop: -space['2xl'] },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: gutter, minHeight: 48 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  sheet: {
    flexGrow: 1,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: space.md,
    paddingHorizontal: gutter,
    boxShadow: '0px -14px 36px rgba(6, 12, 34, 0.35)',
  },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginBottom: space.lg, opacity: 0.8 },
  formMobile: { width: '100%' },
  form: { gap: space.lg },
  heading: { gap: space.xs },
  passwordGroup: { gap: space.sm },
  eye: { width: 44, height: 44, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  forgot: { alignItems: 'flex-end' },
  or: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  guestBlock: { gap: space.sm },
  submit: { gap: space.sm },
  notice: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md, borderWidth: 1 },
  noticeIcon: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  split: { flex: 1, flexDirection: 'row' },
  side: { flex: 1.15, paddingTop: space['2xl'], paddingBottom: space['3xl'], overflow: 'hidden', justifyContent: 'space-between', backgroundColor: AURORA_BASE },
  sideStage: { flex: 1, justifyContent: 'center' },
  pitch: { paddingHorizontal: space['3xl'] + space.sm, gap: space.md },
  pitchBody: { maxWidth: 520 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.xs + 2,
    paddingHorizontal: space.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 148, 87, 0.45)',
    backgroundColor: 'rgba(255, 122, 47, 0.12)',
  },
  facts: { flexDirection: 'row', gap: space.md, marginTop: space.sm },
  fact: {
    flex: 1,
    maxWidth: 190,
    gap: 2,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  formSide: { flex: 1, overflow: 'hidden' },
  deskForm: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: space['3xl'] },
  card: {
    width: '100%',
    maxWidth: 460,
    padding: space['3xl'] + space.xs,
    borderRadius: radius.xl,
    borderWidth: 1,
    boxShadow: '0px 28px 64px rgba(11, 21, 51, 0.14)',
  },
});
