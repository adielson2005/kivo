import { useRouter } from 'expo-router';
import { AtSign, Camera, Trash2, UserRound } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AuthField } from '@/components/auth/AuthField';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Chip, Segmented } from '@/components/ui/Choice';
import { ListGroup, ListRow } from '@/components/ui/List';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { TopBar } from '@/components/ui/TopBar';
import { BIO_MAX, normalizeUsername, PHOTO_RULE, type ProfileErrors, USERNAME_MAX } from '@/domain/profileEdit';
import { ageGroups, dailyMinuteOptions, type Goal, goalOptions, type Interest, interestOptions, type Knowledge, knowledgeOptions } from '@/domain/profile';
import { haptic } from '@/lib/haptics';
import { pickProfilePhoto } from '@/services/photo';
import { profileEdit } from '@/services/profileEdit';
import { useProfile } from '@/store/profile';
import { isRemoteAccount, useSession } from '@/store/session';
import { useToasts } from '@/store/toasts';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Editar perfil: foto, nome, nome de usuário, "sobre você" e as escolhas de estudo.
 * A conta (e-mail, faixa etária, como entra) aparece para conferir.
 *
 * Crianças: o mascote é a foto e não há "sobre você" (LGPD: só o necessário).
 */
export default function ProfileEditScreen() {
  const router = useRouter();
  const { c, e } = useTheme();
  const profile = useProfile();
  const session = useSession((s) => s.session);
  const account = session?.kind === 'account' ? session : null;
  const remote = isRemoteAccount(session);
  const kid = profile.ageGroup === 'kids';
  const age = ageGroups.find((g) => g.id === profile.ageGroup);

  const [name, setName] = useState(profile.nickname || account?.name || '');
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [goal, setGoal] = useState<Goal | null>(profile.goal);
  const [knowledge, setKnowledge] = useState<Knowledge | null>(profile.knowledge);
  const [interests, setInterests] = useState<Interest[]>(profile.interests);
  const [minutes, setMinutes] = useState(String(profile.dailyMinutes));
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const clear = (field: keyof ProfileErrors) => {
    setMessage(null);
    if (errors[field]) setErrors(({ [field]: _done, ...rest }) => rest);
  };

  const changePhoto = async () => {
    setPhotoError(null);
    const picked = await pickProfilePhoto();
    if (!picked.ok) {
      if (!picked.canceled) setPhotoError(picked.message);
      return;
    }
    setPhotoBusy(true);
    const result = await profileEdit.setPhoto(picked.image);
    setPhotoBusy(false);
    if (result.ok) haptic.success();
    else setPhotoError(result.errors.image ?? result.message ?? 'Não deu para salvar a foto.');
  };

  const removePhoto = async () => {
    setPhotoError(null);
    setPhotoBusy(true);
    const result = await profileEdit.removePhoto();
    setPhotoBusy(false);
    if (!result.ok) setPhotoError(result.message ?? 'Não deu para remover a foto.');
  };

  const toggleInterest = (id: Interest) =>
    setInterests((list) => (list.includes(id) ? list.filter((i) => i !== id) : [...list, id]));

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setMessage(null);
    const result = await profileEdit.save({ name, username, bio });
    setSaving(false);
    if (!result.ok) {
      setErrors(result.errors);
      setMessage(result.message ?? null);
      haptic.error();
      return;
    }
    // Escolhas de estudo: ficam no perfil e vão para a conta com a sincronização (até sem rede).
    useProfile.getState().update({ goal, knowledge, interests, dailyMinutes: Number(minutes) });
    useToasts.getState().push({ kind: 'info', title: 'Perfil salvo' });
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  };

  return (
    <Screen
      topBar={<TopBar title="Editar perfil" fallbackHref="/profile" />}
      gap={space['3xl']}
      footer={<Button label="Salvar" loading={saving} onPress={save} testID="profile-edit-save" />}
      testID="profile-edit">
      {/* Foto */}
      <View style={styles.photoRow}>
        {kid ? (
          <Avatar size={88} testID="profile-edit-avatar" />
        ) : (
          <Pressable
            onPress={changePhoto}
            disabled={photoBusy}
            accessibilityRole="button"
            accessibilityLabel={profile.avatar ? 'Trocar foto do perfil' : 'Adicionar foto do perfil'}
            accessibilityHint={`${PHOTO_RULE}. Abre a sua galeria.`}
            style={({ pressed }) => [pressed && styles.pressed]}
            testID="profile-edit-avatar-button">
            <Avatar size={88} testID="profile-edit-avatar" />
            <View style={[styles.photoBadge, { backgroundColor: c.accent, borderColor: c.bg }]}>
              <Camera size={16} color={c.onAccent} strokeWidth={2.4} />
            </View>
          </Pressable>
        )}
        <View style={styles.photoText}>
          {kid ? (
            <Text variant="callout" color="textMuted">
              Em contas de crianças, o mascote é a foto do perfil.
            </Text>
          ) : (
            <>
              <View style={styles.photoActions}>
                <Button
                  label={profile.avatar ? 'Trocar foto' : 'Adicionar foto'}
                  variant="outline"
                  compact
                  block={false}
                  leadingIcon={Camera}
                  loading={photoBusy}
                  onPress={changePhoto}
                  testID="profile-edit-photo"
                />
                {profile.avatar && !photoBusy ? (
                  <Button label="Remover" variant="quiet" compact block={false} leadingIcon={Trash2} onPress={removePhoto} testID="profile-edit-photo-remove" />
                ) : null}
              </View>
              <Text variant="small" color="textSubtle" testID="profile-edit-photo-rule">
                Da sua galeria: {PHOTO_RULE}. Guardamos uma versão pequena, sem localização nem dados do aparelho.
              </Text>
            </>
          )}
          {photoError ? (
            <Text variant="small" color="danger" accessibilityRole="alert">
              {photoError}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Dados pessoais */}
      <Section eyebrow="Sobre você">
        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border, boxShadow: e.card }]}>
          <AuthField
            label="Nome"
            icon={UserRound}
            value={name}
            onChangeText={(v) => {
              setName(v);
              clear('name');
            }}
            error={errors.name}
            maxLength={24}
            autoComplete="name"
            textContentType="nickname"
            testID="profile-edit-name"
          />
          {account ? (
            <View style={styles.fieldGroup}>
              <AuthField
                label="Nome de usuário"
                icon={AtSign}
                value={username}
                onChangeText={(v) => {
                  setUsername(normalizeUsername(v));
                  clear('username');
                }}
                error={errors.username}
                placeholder="ex.: ana.dev"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="username"
                textContentType="username"
                maxLength={USERNAME_MAX + 1}
                testID="profile-edit-username"
              />
              {errors.username ? null : (
                <Text variant="small" color="textSubtle">
                  {remote
                    ? 'Único no Kivo Lab. Letras sem acento, números, ponto e _ (3 a 20).'
                    : 'Letras sem acento, números, ponto e _ (3 a 20).'}
                </Text>
              )}
            </View>
          ) : null}
          {kid ? null : (
            <View style={styles.fieldGroup}>
              <TextField
                label="Sobre você (opcional)"
                value={bio}
                onChangeText={(v) => {
                  setBio(v);
                  clear('bio');
                }}
                placeholder="O que você está aprendendo, o que quer construir…"
                multiline
                maxLength={BIO_MAX + 20}
                style={styles.bio}
                testID="profile-edit-bio"
              />
              <View style={styles.bioFoot}>
                <Text variant="small" color={errors.bio ? 'danger' : 'textSubtle'} style={styles.flex}>
                  {errors.bio ?? 'Evite telefone, endereço e outros dados pessoais.'}
                </Text>
                <Text variant="small" color={bio.trim().length > BIO_MAX ? 'danger' : 'textSubtle'}>
                  {`${bio.trim().length}/${BIO_MAX}`}
                </Text>
              </View>
            </View>
          )}
        </View>
      </Section>

      {/* Estudos */}
      <Section eyebrow="Seus estudos">
        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border, boxShadow: e.card }]}>
          <View style={styles.fieldGroup}>
            <Text variant="caption">Objetivo</Text>
            <View style={styles.chips}>
              {goalOptions.map((o) => (
                <Chip key={o.id} label={o.label} role="radio" selected={goal === o.id} onPress={() => setGoal(o.id)} />
              ))}
            </View>
          </View>
          <View style={styles.fieldGroup}>
            <Text variant="caption">Quanto você já sabe</Text>
            <View style={styles.chips}>
              {knowledgeOptions.map((o) => (
                <Chip key={o.id} label={o.label} role="radio" selected={knowledge === o.id} onPress={() => setKnowledge(o.id)} />
              ))}
            </View>
          </View>
          <View style={styles.fieldGroup}>
            <Text variant="caption">Interesses</Text>
            <View style={styles.chips}>
              {interestOptions.map((o) => (
                <Chip key={o.id} label={o.label} role="checkbox" selected={interests.includes(o.id)} onPress={() => toggleInterest(o.id)} />
              ))}
            </View>
          </View>
          <View style={styles.fieldGroup}>
            <Text variant="caption">Meta diária</Text>
            <Segmented<string>
              label="Minutos de estudo por dia"
              value={minutes}
              onChange={setMinutes}
              options={dailyMinuteOptions.map((m) => ({ value: String(m), label: `${m} min` }))}
            />
          </View>
        </View>
      </Section>

      {/* Conta */}
      {account ? (
        <Section eyebrow="Conta">
          <ListGroup>
            <ListRow title="E-mail" subtitle={account.email} testID="profile-edit-email" />
            {age ? <ListRow title="Faixa etária" subtitle={`${age.label} · ${age.range}`} /> : null}
            {remote ? (
              <ListRow title="Como você entra" subtitle={account.password === false ? 'Com o Google' : 'Com e-mail e senha'} />
            ) : null}
          </ListGroup>
          <Text variant="small" color="textSubtle">
            O e-mail e a faixa etária não mudam por aqui. Para isso, fale com a gente em Privacidade e dados.
          </Text>
        </Section>
      ) : null}

      {message ? (
        <Text variant="small" color="danger" accessibilityRole="alert" testID="profile-edit-error">
          {message}
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  photoText: { flex: 1, gap: space.sm },
  photoBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.75 },
  photoActions: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: space.lg, gap: space.xl },
  fieldGroup: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  bio: { minHeight: 96, textAlignVertical: 'top', paddingTop: space.md },
  bioFoot: { flexDirection: 'row', gap: space.md },
});
