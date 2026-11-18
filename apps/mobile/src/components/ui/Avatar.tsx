import { Image, StyleSheet, View } from 'react-native';

import { MascotHead } from '@/components/mascot/Mascot';
import { useProfile } from '@/store/profile';
import { useTheme } from '@/theme/ThemeProvider';

import { Text } from './Text';

type Props = {
  size?: number;
  /** Outra foto (ex.: a prévia antes de salvar). Sem ela, a do perfil. */
  photo?: string | null;
  testID?: string;
};

/**
 * A imagem da pessoa: a foto do perfil, ou a inicial do nome num quadrado marinho. Crianças
 * usam o mascote (sem foto, por segurança).
 */
export function Avatar({ size = 72, photo, testID }: Props) {
  const { c } = useTheme();
  const nickname = useProfile((s) => s.nickname);
  const saved = useProfile((s) => s.avatar);
  const kid = useProfile((s) => s.ageGroup === 'kids');
  const image = photo === undefined ? saved : photo;
  const radius = Math.round(size * 0.24);

  if (kid) return <MascotHead size={size} face="happy" label="Seu avatar: o mascote da Kivo Lab" />;
  if (image) {
    return (
      <Image
        testID={testID}
        source={{ uri: image }}
        accessibilityLabel="Sua foto de perfil"
        style={[styles.photo, { width: size, height: size, borderRadius: radius, borderColor: c.border }]}
      />
    );
  }
  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel="Sem foto de perfil"
      style={[styles.initial, { width: size, height: size, borderRadius: radius, backgroundColor: c.hero }]}>
      <Text variant={size >= 64 ? 'title' : 'bodyStrong'} color={c.onHero} style={{ fontSize: Math.round(size * 0.38), lineHeight: Math.round(size * 0.46) }}>
        {(nickname.trim()[0] ?? 'K').toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { borderWidth: StyleSheet.hairlineWidth },
  initial: { alignItems: 'center', justifyContent: 'center' },
});
