/**
 * Logotipo KIVO em SVG nativo. Geometria idêntica a brand/build.mjs —
 * altere os dois arquivos juntos.
 */
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';
import { palette } from '@/theme/tokens';

const STROKE = 14;

type InkProps = { ink?: string; dot?: string };

export function SymbolPaths({ ink, dot }: Required<InkProps>) {
  return (
    <>
      <G fill="none" stroke={ink} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M32 24V76" />
        <Path d="M32 52L64 76" />
        <Path d="M32 52L48.5 39" />
      </G>
      <Circle cx={65} cy={26} r={9} fill={dot} />
    </>
  );
}

/** Símbolo "K-caminho" (versão reduzida). */
export function KivoSymbol({ size = 40, ink, dot }: InkProps & { size?: number }) {
  const { c } = useTheme();
  // Caixa visual do símbolo: x 25–74, y 17–83.
  return (
    <Svg width={size * (65 / 82)} height={size} viewBox="17 9 65 82" accessibilityLabel="KIVO">
      <SymbolPaths ink={ink ?? c.brandInk} dot={dot ?? palette.orange500} />
    </Svg>
  );
}

/** Wordmark "kivo" — o pingo do i é o ponto KIVO. */
export function KivoWordmark({ height = 28, ink, dot }: InkProps & { height?: number }) {
  const { c } = useTheme();
  const color = ink ?? c.brandInk;
  return (
    <Svg width={(height * 177) / 72} height={height} viewBox="0 0 177 72" accessibilityLabel="KIVO">
      <G fill="none" stroke={color} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M7 7V65" />
        <Path d="M33 31L7 48L34 65" />
        <Path d="M57 31V65" />
        <Path d="M79 31L96 65L113 31" />
        <Circle cx={153} cy={48} r={17} />
      </G>
      <Circle cx={57} cy={10} r={8.5} fill={dot ?? palette.orange500} />
    </Svg>
  );
}

/** Bloco do app (ícone): quadrado arredondado com o símbolo. */
export function KivoTile({ size = 40, bg, ink }: { size?: number; bg?: string; ink?: string }) {
  const { scheme } = useTheme();
  const fill = bg ?? (scheme === 'dark' ? palette.navy700 : palette.navy900);
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Rect width={100} height={100} rx={24} fill={fill} />
      <G transform="translate(50 50) scale(0.92) translate(-49.5 -50)">
        <SymbolPaths ink={ink ?? palette.ivory100} dot={palette.orange500} />
      </G>
    </Svg>
  );
}

/** Versão horizontal: bloco + wordmark. */
export function KivoLogo({ height = 32 }: { height?: number }) {
  return (
    <Svg width={(height * (72 + 24 + 177)) / 72} height={height} viewBox="0 0 273 72" accessibilityLabel="KIVO">
      <LogoInner />
    </Svg>
  );
}

function LogoInner() {
  const { c, scheme } = useTheme();
  const tileBg = scheme === 'dark' ? palette.navy700 : palette.navy900;
  return (
    <>
      <Rect width={72} height={72} rx={18} fill={tileBg} />
      <G transform="translate(36 36) scale(0.6624) translate(-49.5 -50)">
        <SymbolPaths ink={palette.ivory100} dot={palette.orange500} />
      </G>
      <G transform="translate(96 0)">
        <G fill="none" stroke={c.brandInk} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M7 7V65" />
          <Path d="M33 31L7 48L34 65" />
          <Path d="M57 31V65" />
          <Path d="M79 31L96 65L113 31" />
          <Circle cx={153} cy={48} r={17} />
        </G>
        <Circle cx={57} cy={10} r={8.5} fill={palette.orange500} />
      </G>
    </>
  );
}
