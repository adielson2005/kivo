import { useWindowDimensions } from 'react-native';

/** Celulares compactos (ex.: 320–359 pt de largura): reduzimos títulos e código. */
export const COMPACT_WIDTH = 360;
/** A partir daqui (tablets), o conteúdo fica centralizado com largura máxima. */
export const WIDE_WIDTH = 700;
/** Navegador de computador: menu lateral, colunas e diálogos centralizados. */
export const DESKTOP_WIDTH = 1024;

export function useLayout() {
  const { width, height, fontScale } = useWindowDimensions();
  return {
    width,
    height,
    compact: width < COMPACT_WIDTH,
    wide: width >= WIDE_WIDTH,
    desktop: width >= DESKTOP_WIDTH,
    /** Fonte do sistema bem ampliada: preferir uma coluna e textos sem truncar. */
    largeText: fontScale >= 1.3,
  };
}
