/**
 * Pessoas (amigos, pedidos, resultados da busca): a foto (ou a inicial) e uma linha com nome,
 * @usuário e ID, e as ações ao lado.
 */
import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { formatPublicId } from '@/domain/identity';
import { type Person, photoUri } from '@/services/friends';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export function PersonAvatar({ person, size = 44 }: { person: Pick<Person, 'name' | 'avatar_url'>; size?: number }) {
  const { c } = useTheme();
  const uri = photoUri(person.avatar_url);
  const round = { width: size, height: size, borderRadius: size / 2 };
  if (uri) {
    return (
      <Image source={{ uri }} accessibilityLabel={`Foto de ${person.name}`} style={[round, { borderColor: c.border }, styles.photo]} />
    );
  }
  return (
    <View style={[round, styles.initial, { backgroundColor: c.hero }]} accessible accessibilityLabel={`Sem foto: ${person.name}`}>
      <Text variant="bodyStrong" color={c.onHero} style={{ fontSize: Math.round(size * 0.4), lineHeight: Math.round(size * 0.5) }}>
        {(person.name.trim()[0] ?? '?').toUpperCase()}
      </Text>
    </View>
  );
}

/** "@ana.dev · ID 482 139 075" (ou só o ID). */
export const handleOf = (person: Pick<Person, 'username' | 'public_id'>) =>
  [person.username ? `@${person.username}` : null, `ID ${formatPublicId(person.public_id)}`].filter(Boolean).join(' · ');

export function PersonRow({
  person,
  subtitle,
  actions,
  onPress,
  testID,
}: {
  person: Person;
  subtitle?: string;
  actions?: ReactNode;
  onPress?: () => void;
  testID?: string;
}) {
  const { c } = useTheme();
  return (
    <View style={[styles.row, { borderColor: c.border }]} testID={testID}>
      <Pressable
        style={({ pressed }) => [styles.who, pressed && styles.pressed]}
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={onPress ? `Abrir o perfil de ${person.name}` : undefined}>
        <PersonAvatar person={person} />
        <View style={styles.text}>
          <Text variant="bodyStrong" numberOfLines={1}>
            {person.name}
          </Text>
          <Text variant="small" color="textMuted" numberOfLines={1}>
            {subtitle ?? handleOf(person)}
          </Text>
        </View>
      </Pressable>
      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { borderWidth: StyleSheet.hairlineWidth },
  initial: { alignItems: 'center', justifyContent: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexWrap: 'wrap',
  },
  who: { flexDirection: 'row', alignItems: 'center', gap: space.md, flex: 1, minWidth: 180 },
  text: { flex: 1, gap: 2 },
  actions: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  pressed: { opacity: 0.7 },
});
