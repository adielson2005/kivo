import { useRouter } from 'expo-router';
import { ArrowRight, Compass, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, UserRound, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, type TextInputInstance, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthField } from '@/components/auth/AuthField';
import { LoginStage } from '@/components/auth/LoginStage';
import { PasswordMeter } from '@/components/auth/PasswordMeter';
import { KivoTile, KivoWordmark } from '@/components/brand/Logo';
import { MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Choice';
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
  const mood = loginMood({ mode, focus, showPassword, status, error: firstError ? errors[firstError] : null, name: greetName });

  // Entre um campo e outro o foco "pisca"; o atraso evita o mascote trocar de pose à toa.
  const focusField = (f: Field) => {
    if (blurTimer.current) clearTimeout(blurTimer.current);
    setFocus(f);
  };
  const blurField = () => {
    blurTimer.current = setTimeout(() => setFocus(null), 160);
  };
  const refFor = (f: Field) => (f === 'name' ? nameRef : f === 'email' ? emailRef : passwordRef);

  const edit = (f: Field, set: (v: string) => void) => (value: string) => {
    set(value);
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
    setStatus('loading');
    Keyboard.dismiss();
    const result = signup ? await auth.signUp({ name, email, password }) : await auth.signIn({ email, password });
    if (!result.ok) {
      setStatus('idle');
      setErrors(result.errors);
      haptic.error();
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
      <Segmented<AuthMode>
        label="Entrar ou criar conta"
        value={mode}
        onChange={switchMode}
        options={[
          { value: 'signin', label: 'Entrar' },
          { value: 'signup', label: 'Criar conta' },
        ]}
      />
      <View style={styles.heading}>
        <Text variant="title" accessibilityRole="header">
          {signup ? 'Comece sua jornada' : guest ? 'Entre na sua conta' : 'Bem-vindo de volta'}
        </Text>
        <Text variant="callout" color="textMuted">
          {signup ? 'O essencial é grátis para sempre. Leva menos de um minuto.' : 'Seu caminho, suas conquistas e sua revisão te esperam.'}
        </Text>
      </View>

      {signup ? (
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
      ) : null}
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

      <Button
        label={signup ? 'Criar conta grátis' : 'Entrar'}
        icon={ArrowRight}
        loading={status === 'loading'}
        disabled={status === 'success'}
        onPress={submit}
        testID="login-submit"
      />

      <View style={styles.or}>
        <View style={[styles.line, { backgroundColor: c.border }]} />
        <Text variant="small" color="textSubtle">
          ou
        </Text>
        <View style={[styles.line, { backgroundColor: c.border }]} />
      </View>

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

      <View style={[styles.notice, { backgroundColor: c.surfaceMuted }]} testID="login-prototype-notice">
        <ShieldCheck size={16} color={c.textMuted} />
        <Text variant="small" color="textMuted" style={styles.flex}>
          Protótipo: ainda não há servidor. A conta fica só neste aparelho e a senha não é guardada.
        </Text>
      </View>
    </View>
  );

  const resetSheet = (
    <ResetSheet key={resetKey} visible={resetOpen} initialEmail={email} onClose={() => setResetOpen(false)} />
  );

  if (desktop) {
    return (
      <View style={[styles.split, { backgroundColor: c.bg }]} testID="login">
        <View style={[styles.side, { backgroundColor: c.hero }]}>
          <View style={styles.heroTop}>
            {brand}
            {close}
          </View>
          <View style={styles.sideStage}>
            <LoginStage mood={mood} mascotSize={230} height={Math.min(480, Math.max(380, height * 0.52))} />
          </View>
          <View style={styles.pitch}>
            <Text variant="eyebrow" color={c.onHeroMuted}>
              Aulas · jogos · provas
            </Text>
            <Text variant="display" color={c.onHero}>
              Tecnologia se aprende fazendo.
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
          </View>
        </View>
        <ScrollView style={styles.flex} contentContainerStyle={styles.deskForm} keyboardShouldPersistTaps="handled">
          <View style={styles.formDesk}>{form}</View>
        </ScrollView>
        {resetSheet}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={[styles.flex, { backgroundColor: c.hero }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined} testID="login">
      {/* Palco fixo no topo: só o formulário rola, então o mascote nunca some. */}
      <View style={[styles.hero, { backgroundColor: c.hero, paddingTop: insets.top + space.sm }]}>
        <View style={[styles.heroTop, wide && styles.narrow]}>
          {brand}
          {close}
        </View>
        <Animated.View style={[styles.stageBox, stageStyle]}>
          <LoginStage mood={mood} mascotSize={typing ? 96 : compact ? 116 : 140} compact={typing || compact} />
        </Animated.View>
      </View>
      <ScrollView
        style={[styles.flex, styles.overlap]}
        contentContainerStyle={styles.grow}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={[styles.sheet, { backgroundColor: c.bg, paddingBottom: Math.max(insets.bottom, space.xl) }]}>
          <View style={[styles.formMobile, wide && styles.narrow]}>{form}</View>
        </View>
      </ScrollView>
      {resetSheet}
    </KeyboardAvoidingView>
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
          text="Pronto! Neste protótipo **nenhum e-mail é enviado**: as contas chegam junto com o servidor da Kivo Lab."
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
  hero: { paddingBottom: space['2xl'], overflow: 'hidden' },
  stageBox: { overflow: 'hidden' },
  overlap: { marginTop: -space['2xl'] },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: gutter, minHeight: 48 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  sheet: {
    flexGrow: 1,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: space.xl,
    paddingHorizontal: gutter,
  },
  formMobile: { width: '100%' },
  form: { gap: space.lg },
  heading: { gap: space.xs },
  eye: { width: 44, height: 44, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  forgot: { alignItems: 'flex-end', marginTop: -space.sm },
  or: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, padding: space.md, borderRadius: radius.md },
  split: { flex: 1, flexDirection: 'row' },
  side: { flex: 1.1, paddingTop: space['2xl'], paddingBottom: space['3xl'], overflow: 'hidden', justifyContent: 'space-between' },
  sideStage: { flex: 1, justifyContent: 'center' },
  pitch: { paddingHorizontal: space['3xl'], gap: space.sm },
  facts: { flexDirection: 'row', gap: space['2xl'], marginTop: space.md },
  fact: { gap: 2 },
  deskForm: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: space['3xl'] },
  formDesk: { width: '100%', maxWidth: 420 },
});
