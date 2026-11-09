import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Mascot } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { space } from '@/theme/tokens';

/** Endereço inexistente (comum na web): o mascote orienta de volta, sem jargão de erro. */
export default function NotFound() {
  const router = useRouter();
  return (
    <Screen footer={<Button label="Voltar ao início" onPress={() => router.replace('/')} testID="not-found-home" />}>
      <View style={styles.root}>
        <Mascot pose="think" face="curious" size={150} />
        <Text variant="title" align="center" accessibilityRole="header">
          Esta página não existe
        </Text>
        <Text variant="body" color="textMuted" align="center">
          O endereço pode ter mudado ou ter um erro de digitação. Vamos voltar para um lugar conhecido?
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: space.md, paddingTop: space['3xl'] },
});
