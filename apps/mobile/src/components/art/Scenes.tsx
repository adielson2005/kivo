/**
 * Cenas ilustradas do Kivo Lab. Linguagem visual: traço grosso arredondado,
 * caminhos pontilhados e o ponto laranja marcando "o próximo passo".
 */
import { View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { SymbolPaths } from '@/components/brand/Logo';
import { useTheme } from '@/theme/ThemeProvider';
import { palette } from '@/theme/tokens';

export type SceneId =
  | 'path'
  | 'blocks'
  | 'careers'
  | 'coffee'
  | 'boxes'
  | 'umbrella'
  | 'checkpoint'
  | 'computer'
  | 'scoreboard'
  | 'fork';

export function Scene({ id, width = 300 }: { id: SceneId; width?: number }) {
  const { c, cat, scheme } = useTheme();
  const ink = c.brandInk;
  const soft = scheme === 'dark' ? '#1C2A52' : palette.ivory200;
  const surface = c.surface;
  const dash = scheme === 'dark' ? '#33447A' : palette.ivory400;
  const height = (width * 220) / 320;

  const body = (() => {
    switch (id) {
      case 'path':
        return (
          <G>
            <Path
              d="M60 170 C120 170 110 110 170 110 S 240 60 270 50"
              fill="none"
              stroke={dash}
              strokeWidth={5}
              strokeDasharray="1 14"
              strokeLinecap="round"
            />
            <G transform="translate(18 110) scale(0.9)">
              <SymbolPaths ink={ink} dot={palette.orange500} />
            </G>
            <Circle cx={170} cy={110} r={14} fill={cat.data.fg} />
            <Path d="M163 110 l5 5 l9 -10" stroke="#fff" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx={222} cy={74} r={10} fill={surface} stroke={ink} strokeWidth={4} />
            <Circle cx={272} cy={48} r={16} fill={palette.orange500} />
          </G>
        );
      case 'blocks':
        return (
          <G>
            {[0, 1, 2].map((i) => (
              <G key={i} transform={`translate(${70 + i * 8} ${40 + i * 44})`}>
                <Rect width={170} height={34} rx={9} fill={i === 1 ? soft : surface} stroke={ink} strokeWidth={3} />
                <Circle cx={20} cy={17} r={8} fill={i === 2 ? palette.orange500 : cat.logic.fg} />
                <Rect x={38} y={13} width={[90, 70, 100][i]} height={8} rx={4} fill={dash} />
              </G>
            ))}
            <G transform="translate(228 70) rotate(-6)">
              <Rect width={70} height={34} rx={9} fill={palette.orange500} />
              <Rect x={14} y={13} width={40} height={8} rx={4} fill={palette.navy900} opacity={0.35} />
            </G>
            <Circle cx={56} cy={170} r={18} fill={cat.data.fg} />
            <Path d="M47 170 l6 6 l12 -13" stroke="#fff" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </G>
        );
      case 'careers': {
        const ends = [
          { x: 250, y: 40, t: cat.dev },
          { x: 270, y: 110, t: cat.ai },
          { x: 250, y: 180, t: cat.security },
        ];
        return (
          <G>
            {ends.map((e, i) => (
              <Path
                key={i}
                d={`M90 110 C150 110 170 ${e.y} ${e.x - 22} ${e.y}`}
                fill="none"
                stroke={dash}
                strokeWidth={5}
                strokeDasharray="1 13"
                strokeLinecap="round"
              />
            ))}
            {ends.map((e, i) => (
              <G key={`e${i}`}>
                <Rect x={e.x - 22} y={e.y - 22} width={44} height={44} rx={12} fill={e.t.soft} stroke={e.t.fg} strokeWidth={3} />
                <Circle cx={e.x} cy={e.y} r={7} fill={e.t.fg} />
              </G>
            ))}
            <Circle cx={70} cy={110} r={30} fill={surface} stroke={ink} strokeWidth={5} />
            <Circle cx={70} cy={110} r={11} fill={palette.orange500} />
          </G>
        );
      }
      case 'coffee':
        return (
          <G>
            <Path d="M96 60 c-8 -12 8 -18 0 -30 M120 60 c-8 -12 8 -18 0 -30 M144 60 c-8 -12 8 -18 0 -30" stroke={dash} strokeWidth={5} fill="none" strokeLinecap="round" />
            <Path d="M70 76 H170 V140 C170 166 150 182 120 182 C90 182 70 166 70 140 Z" fill={surface} stroke={ink} strokeWidth={5} strokeLinejoin="round" />
            <Path d="M170 96 C196 96 198 136 170 138" fill="none" stroke={ink} strokeWidth={5} strokeLinecap="round" />
            <Rect x={82} y={88} width={76} height={14} rx={7} fill="#8B5A3C" />
            {[0, 1, 2].map((i) => (
              <G key={i} transform={`translate(${218} ${50 + i * 52})`}>
                <Circle r={16} fill={i === 2 ? palette.orange500 : cat.logic.fg} />
                <Rect x={24} y={-4} width={44} height={8} rx={4} fill={dash} />
              </G>
            ))}
            <Line x1={218} y1={68} x2={218} y2={84} stroke={dash} strokeWidth={4} strokeLinecap="round" />
            <Line x1={218} y1={120} x2={218} y2={136} stroke={dash} strokeWidth={4} strokeLinecap="round" />
          </G>
        );
      case 'boxes':
        return (
          <G>
            {[0, 1, 2].map((i) => {
              const x = 30 + i * 92;
              const open = i === 1;
              return (
                <G key={i} transform={`translate(${x} 70)`}>
                  {open ? (
                    <G>
                      <Path d="M0 30 L18 0 H62 L80 30" fill="none" stroke={ink} strokeWidth={4} strokeLinejoin="round" />
                      <Circle cx={40} cy={10} r={14} fill={palette.orange500} />
                    </G>
                  ) : null}
                  <Rect y={30} width={80} height={80} rx={10} fill={open ? cat.dev.soft : surface} stroke={ink} strokeWidth={4} />
                  <Rect x={14} y={48} width={52} height={14} rx={4} fill={cat.dev.fg} />
                  <Rect x={14} y={74} width={34} height={8} rx={4} fill={dash} />
                </G>
              );
            })}
          </G>
        );
      case 'umbrella':
        return (
          <G>
            <Path d="M70 70 a26 26 0 0 1 50 -10 a20 20 0 0 1 30 26 H72 a16 16 0 0 1 -2 -16 Z" fill={soft} stroke={ink} strokeWidth={4} strokeLinejoin="round" />
            <Path d="M86 100 l-6 14 M106 100 l-6 14 M126 100 l-6 14" stroke={cat.infra.fg} strokeWidth={4} strokeLinecap="round" />
            <Path d="M110 130 V150 M110 150 C110 150 160 150 200 110 M110 150 C110 150 160 150 200 190" fill="none" stroke={dash} strokeWidth={4} strokeLinecap="round" />
            <Path d="M206 96 a26 26 0 0 1 52 0 Z" fill={palette.orange500} />
            <Path d="M232 96 V122 a6 6 0 0 1 -12 0" fill="none" stroke={ink} strokeWidth={4} strokeLinecap="round" />
            <Circle cx={232} cy={190} r={16} fill={cat.logic.fg} />
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const a = (i * Math.PI) / 3;
              return (
                <Line key={i} x1={232 + Math.cos(a) * 22} y1={190 + Math.sin(a) * 22} x2={232 + Math.cos(a) * 30} y2={190 + Math.sin(a) * 30} stroke={cat.logic.fg} strokeWidth={4} strokeLinecap="round" />
              );
            })}
          </G>
        );
      case 'computer': {
        // O computador executa linha por linha: feitas (verde), atual (laranja), próximas.
        const lineColor = '#2E3F73';
        return (
          <G>
            <Rect x={56} y={20} width={208} height={144} rx={14} fill={palette.navy900} />
            {[0, 1, 2, 3].map((i) => {
              const state = i < 2 ? 'done' : i === 2 ? 'now' : 'next';
              const y = 50 + i * 28;
              return (
                <G key={i}>
                  {state === 'now' ? <Rect x={56} y={y - 12} width={208} height={24} fill={palette.orange500} opacity={0.18} /> : null}
                  <Circle cx={84} cy={y} r={7} fill={state === 'done' ? cat.data.fg : state === 'now' ? palette.orange500 : lineColor} />
                  <Rect x={100} y={y - 4} width={[110, 84, 124, 70][i]} height={8} rx={4} fill={state === 'now' ? palette.ivory100 : lineColor} />
                </G>
              );
            })}
            <Path d="M146 164 L138 190 H182 L174 164 Z" fill={ink} />
            <Rect x={112} y={188} width={96} height={10} rx={5} fill={ink} />
          </G>
        );
      }
      case 'scoreboard':
        // A etiqueta fica, o valor muda: placar = variável.
        return (
          <G>
            <Rect x={50} y={52} width={220} height={124} rx={18} fill={palette.navy900} />
            <Rect x={116} y={34} width={88} height={30} rx={8} fill={palette.orange500} />
            <Rect x={132} y={45} width={56} height={8} rx={4} fill={palette.navy900} opacity={0.4} />
            <SvgText x={112} y={146} fontSize={64} fontFamily="Manrope_800ExtraBold" fill={palette.ivory100} textAnchor="middle">
              2
            </SvgText>
            <Circle cx={160} cy={104} r={5} fill={'#55638C'} />
            <Circle cx={160} cy={126} r={5} fill={'#55638C'} />
            <SvgText x={208} y={146} fontSize={64} fontFamily="Manrope_800ExtraBold" fill={palette.ivory100} textAnchor="middle">
              3
            </SvgText>
            <G transform="translate(236 70)">
              <Rect x={-4} y={-18} width={46} height={28} rx={8} fill={cat.data.fg} />
              <SvgText x={19} y={2} fontSize={16} fontFamily="Manrope_800ExtraBold" fill="#FFFFFF" textAnchor="middle">
                +1
              </SvgText>
            </G>
          </G>
        );
      case 'fork':
        // Uma decisão divide o caminho: SE verdadeiro por cima, SENÃO por baixo.
        return (
          <G>
            <Path d="M36 110 H118" stroke={dash} strokeWidth={5} strokeDasharray="1 13" strokeLinecap="round" />
            <Circle cx={36} cy={110} r={9} fill={ink} />
            <Path d="M162 110 C206 110 206 56 252 56" fill="none" stroke={cat.data.fg} strokeWidth={5} strokeLinecap="round" />
            <Path d="M162 110 C206 110 206 164 252 164" fill="none" stroke={dash} strokeWidth={5} strokeDasharray="1 13" strokeLinecap="round" />
            <Rect x={118} y={88} width={44} height={44} rx={10} fill={palette.orange500} transform="rotate(45 140 110)" />
            <SvgText x={140} y={120} fontSize={28} fontFamily="Manrope_800ExtraBold" fill={palette.navy900} textAnchor="middle">
              ?
            </SvgText>
            <Circle cx={268} cy={56} r={18} fill={cat.data.fg} />
            <Path d="M259 56 l6 6 l11 -12" stroke="#FFFFFF" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx={268} cy={164} r={18} fill={surface} stroke={ink} strokeWidth={4} />
            <SvgText x={206} y={42} fontSize={14} fontFamily="JetBrainsMono_500Medium" fill={c.textMuted} textAnchor="middle">
              sim
            </SvgText>
            <SvgText x={206} y={190} fontSize={14} fontFamily="JetBrainsMono_500Medium" fill={c.textMuted} textAnchor="middle">
              não
            </SvgText>
          </G>
        );
      case 'checkpoint':
        return (
          <G>
            <Path d="M40 180 C110 180 120 120 180 120" fill="none" stroke={dash} strokeWidth={5} strokeDasharray="1 14" strokeLinecap="round" />
            {[0, 1, 2].map((i) => (
              <Circle key={i} cx={40 + i * 50} cy={180 - i * 22} r={10} fill={cat.data.fg} />
            ))}
            <Line x1={200} y1={40} x2={200} y2={180} stroke={ink} strokeWidth={6} strokeLinecap="round" />
            <Path d="M200 44 H270 L254 70 L270 96 H200 Z" fill={palette.orange500} />
          </G>
        );
    }
  })();

  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants">
      <Svg width={width} height={height} viewBox="0 0 320 220">
        {body}
      </Svg>
    </View>
  );
}

type Mood = 'happy' | 'thinking' | 'oops';

/** "Pontinho": o ponto laranja da marca como personagem — usado na experiência infantil. */
export function DotBuddy({ size = 56, mood = 'happy' }: { size?: number; mood?: Mood }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Pontinho, o guia do Kivo Lab">
      <Circle cx={50} cy={54} r={40} fill={palette.orange500} />
      <Circle cx={36} cy={48} r={6} fill={palette.navy900} />
      <Circle cx={64} cy={48} r={6} fill={palette.navy900} />
      {mood === 'happy' ? (
        <Path d="M36 64 Q50 76 64 64" stroke={palette.navy900} strokeWidth={5} fill="none" strokeLinecap="round" />
      ) : mood === 'thinking' ? (
        <Path d="M40 68 H60" stroke={palette.navy900} strokeWidth={5} strokeLinecap="round" />
      ) : (
        <Circle cx={50} cy={68} r={6} fill="none" stroke={palette.navy900} strokeWidth={5} />
      )}
      <Path d="M50 14 V6" stroke={palette.navy900} strokeWidth={5} strokeLinecap="round" />
    </Svg>
  );
}
