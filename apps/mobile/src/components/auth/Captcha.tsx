/**
 * Captcha (Cloudflare Turnstile), pedido pela API só para quem parece suspeito.
 *
 * Na web, ver Captcha.web.tsx (o widget de verdade). No Android/iOS o app ainda não tem onde
 * mostrar o widget: a pessoa espera alguns minutos (a desconfiança passa sozinha) ou entra
 * pelo site, que tem o captcha.
 */
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { space } from '@/theme/tokens';

export type CaptchaProps = {
  /** Chave pública do widget, enviada pela API junto com o pedido de captcha. */
  siteKey: string;
  /** Token do captcha resolvido; null quando ele expira e precisa ser resolvido de novo. */
  onToken: (token: string | null) => void;
  testID?: string;
};

/** O widget aparece nesta plataforma? (No celular, não: só o aviso.) */
export const captchaSupported = false;

export function Captcha({ testID }: CaptchaProps) {
  return (
    <View style={styles.box} testID={testID}>
      <Text variant="small" color="textMuted" accessibilityRole="alert">
        Por segurança, espere alguns minutos antes de tentar de novo, ou entre pelo site do Kivo Lab.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ box: { paddingVertical: space.xs } });
