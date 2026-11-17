/**
 * Logotipo Kivo Lab em SVG nativo. Geometria idêntica a brand/build.mjs —
 * altere os dois arquivos juntos.
 */
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';
import { palette } from '@/theme/tokens';

const STROKE = 14;
/** Largura do wordmark "kivo lab" na grade de 72 de altura. */
const WORD_W = 333;

/** "kivo" + "lab" no mesmo traço monolinear; "lab" começa em x=203. */
function WordmarkPaths({ ink, dot }: { ink: string; dot: string }) {
  return (
    <>
      <G fill="none" stroke={ink} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M7 7V65" />
        <Path d="M33 31L7 48L34 65" />
        <Path d="M57 31V65" />
        <Path d="M79 31L96 65L113 31" />
        <Circle cx={153} cy={48} r={17} />
        <G transform="translate(203 0)">
          <Path d="M7 7V65" />
          <Circle cx={48} cy={48} r={17} />
          <Path d="M65 31V65" />
          <Path d="M89 7V65" />
          <Circle cx={106} cy={48} r={17} />
        </G>
      </G>
      <Circle cx={57} cy={10} r={8.5} fill={dot} />
    </>
  );
}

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
    <Svg width={size * (65 / 82)} height={size} viewBox="17 9 65 82" accessibilityLabel="Kivo Lab">
      <SymbolPaths ink={ink ?? c.brandInk} dot={dot ?? palette.orange500} />
    </Svg>
  );
}

/** Wordmark "kivo lab" — o pingo do i é o ponto laranja da marca. */
export function KivoWordmark({ height = 28, ink, dot }: InkProps & { height?: number }) {
  const { c } = useTheme();
  const color = ink ?? c.brandInk;
  return (
    <Svg width={(height * WORD_W) / 72} height={height} viewBox={`0 0 ${WORD_W} 72`} accessibilityLabel="Kivo Lab">
      <WordmarkPaths ink={color} dot={dot ?? palette.orange500} />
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

/** Versão horizontal: bloco + wordmark. `onDark`: sobre o painel marinho (wordmark claro). */
export function KivoLogo({ height = 32, onDark = false }: { height?: number; onDark?: boolean }) {
  return (
    <Svg width={(height * (72 + 24 + WORD_W)) / 72} height={height} viewBox={`0 0 ${72 + 24 + WORD_W} 72`} accessibilityLabel="Kivo Lab">
      <LogoInner onDark={onDark} />
    </Svg>
  );
}

function LogoInner({ onDark }: { onDark: boolean }) {
  const { c, scheme } = useTheme();
  const tileBg = scheme === 'dark' || onDark ? palette.navy700 : palette.navy900;
  return (
    <>
      <Rect width={72} height={72} rx={18} fill={tileBg} />
      <G transform="translate(36 36) scale(0.6624) translate(-49.5 -50)">
        <SymbolPaths ink={palette.ivory100} dot={palette.orange500} />
      </G>
      <G transform="translate(96 0)">
        <WordmarkPaths ink={onDark ? palette.ivory100 : c.brandInk} dot={palette.orange500} />
      </G>
    </>
  );
}
