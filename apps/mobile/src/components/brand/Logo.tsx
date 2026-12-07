/**
 * Logotipo Kivo Lab em SVG nativo. Geometria idêntica a brand/build.mjs —
 * altere os dois arquivos juntos.
 */
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { isHolidaySeason } from '@/lib/season';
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

/**
 * Gorro de Natal estilo Mercado Livre: cone vermelho caído na diagonal sobre a
 * "cabeça" do K, aba branca fofa e pompom pendurado embaixo, à esquerda, com um
 * contorno escuro fino (acabamento de adesivo). Coordenadas no espaço do **bloco**
 * (0–100, o mesmo da `KivoTile`): desenhado como irmão do símbolo, não dentro da
 * transform dele. O ponto laranja da marca fica à mostra, à direita do gorro.
 * Geometria igual à do ícone do app (brand/build.mjs) e do favicon do site.
 */
export function SantaHatPaths() {
  return (
    <G stroke="#20315A" strokeWidth={1.3} strokeLinejoin="round">
      <Path d="M14 30 C 7 13 26 2 45 6 C 61 9 66 20 60 27 C 49 21 30 22 18 29 Z" fill="#E33B3B" />
      <Path d="M45 6 C 61 9 66 20 60 27 C 54 23 48 22 43 22 C 46 14 47 9 45 6 Z" fill="#B82A2A" stroke="none" />
      <Path
        d="M11 33 Q8 27 14 25 Q17 21 21 24 Q25 21 29 24 Q33 21 37 24 Q41 21 45 24 Q49 22 52 26 Q56 24 58 29 Q59 34 53 35 Q33 40 18 39 Q12 39 11 33 Z"
        fill="#FFFFFF"
      />
      <Circle cx={13} cy={39} r={6.5} fill="#FFFFFF" />
    </G>
  );
}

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

/** Bloco do app (ícone): quadrado arredondado com o símbolo. Na temporada, com gorro. */
export function KivoTile({
  size = 40,
  bg,
  ink,
  hat = isHolidaySeason(),
}: {
  size?: number;
  bg?: string;
  ink?: string;
  hat?: boolean;
}) {
  const { scheme } = useTheme();
  const fill = bg ?? (scheme === 'dark' ? palette.navy700 : palette.navy900);
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Rect width={100} height={100} rx={24} fill={fill} />
      <G transform="translate(50 50) scale(0.92) translate(-49.5 -50)">
        <SymbolPaths ink={ink ?? palette.ivory100} dot={palette.orange500} />
      </G>
      {hat ? <SantaHatPaths /> : null}
    </Svg>
  );
}

/** Versão horizontal: bloco + wordmark. `onDark`: sobre o painel marinho (wordmark claro). */
export function KivoLogo({
  height = 32,
  onDark = false,
  hat = isHolidaySeason(),
}: {
  height?: number;
  onDark?: boolean;
  hat?: boolean;
}) {
  return (
    <Svg width={(height * (72 + 24 + WORD_W)) / 72} height={height} viewBox={`0 0 ${72 + 24 + WORD_W} 72`} accessibilityLabel="Kivo Lab">
      <LogoInner onDark={onDark} hat={hat} />
    </Svg>
  );
}

function LogoInner({ onDark, hat }: { onDark: boolean; hat: boolean }) {
  const { c, scheme } = useTheme();
  const tileBg = scheme === 'dark' || onDark ? palette.navy700 : palette.navy900;
  return (
    <>
      <Rect width={72} height={72} rx={18} fill={tileBg} />
      <G transform="translate(36 36) scale(0.6624) translate(-49.5 -50)">
        <SymbolPaths ink={palette.ivory100} dot={palette.orange500} />
      </G>
      {hat ? (
        <G transform="scale(0.72)">
          <SantaHatPaths />
        </G>
      ) : null}
      <G transform="translate(96 0)">
        <WordmarkPaths ink={onDark ? palette.ivory100 : c.brandInk} dot={palette.orange500} />
      </G>
    </>
  );
}
