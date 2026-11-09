import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useLayout } from '@/hooks/useLayout';
import { space } from '@/theme/tokens';

type Props = {
  /** Coluna principal (conteúdo de estudo). */
  main: ReactNode;
  /** Coluna de apoio (jogos, progresso, ajustes). */
  side: ReactNode;
  gap?: number;
};

/**
 * Duas colunas no desktop; no celular e no tablet, uma coluna só, na mesma
 * ordem (principal primeiro). Mantém a prioridade do conteúdo em qualquer tela.
 */
export function Columns({ main, side, gap = space['3xl'] }: Props) {
  const { desktop } = useLayout();
  if (!desktop) {
    return (
      <>
        {main}
        {side}
      </>
    );
  }
  return (
    <View style={[styles.row, { gap: space['3xl'] }]}>
      <View style={[styles.main, { gap }]}>{main}</View>
      <View style={[styles.side, { gap }]}>{side}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  main: { flex: 1.55, minWidth: 0 },
  side: { flex: 1, minWidth: 0 },
});
