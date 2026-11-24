/**
 * Ilustrações próprias dos mini-jogos. Geometria simples, mesma espessura
 * de traço e cantos da marca — explicam a mecânica do jogo num relance.
 */
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

import type { GameId } from '@/content/games';
import { useTheme } from '@/theme/ThemeProvider';
import { categoryColors, palette } from '@/theme/tokens';

type Props = { game: GameId; width?: number; muted?: boolean };

export function GameArt({ game, width = 160, muted = false }: Props) {
  const { scheme } = useTheme();
  const cat = categoryColors[scheme];
  const surface = scheme === 'dark' ? '#121212' : palette.white;
  const line = scheme === 'dark' ? '#363636' : '#D9D2C2';
  const code = palette.navy900;
  const codeLine = '#2E3F73';
  const height = (width * 100) / 160;

  const art = (() => {
    switch (game) {
      case 'algorithm': {
        const t = cat.logic;
        return (
          <G>
            <Path d="M30 30 V52 M44 56 V78" stroke={t.fg} strokeWidth={3} strokeDasharray="2 5" strokeLinecap="round" />
            {[0, 1, 2].map((i) => (
              <G key={i} transform={`translate(${18 + i * 14} ${12 + i * 26})`}>
                <Rect width={104} height={20} rx={6} fill={surface} stroke={t.ink} strokeWidth={2} />
                <Circle cx={12} cy={10} r={6} fill={i === 2 ? palette.orange500 : t.fg} />
                <Rect x={24} y={7} width={46 - i * 8} height={6} rx={3} fill={line} />
              </G>
            ))}
          </G>
        );
      }
      case 'bug-hunt': {
        const t = cat.security;
        return (
          <G>
            <Rect x={16} y={10} width={112} height={80} rx={10} fill={code} />
            {[0, 1, 2, 3, 4].map((i) => (
              <G key={i}>
                {i === 2 ? <Rect x={16} y={20 + i * 14} width={112} height={12} fill={t.fg} opacity={0.28} /> : null}
                <Rect x={26} y={23 + i * 14} width={6} height={6} rx={1.5} fill="#55638C" />
                <Rect x={38} y={23 + i * 14} width={[50, 64, 40, 58, 30][i]} height={6} rx={3} fill={i === 2 ? t.fg : codeLine} />
              </G>
            ))}
            <Circle cx={112} cy={60} r={17} fill="none" stroke={palette.orange500} strokeWidth={5} />
            <Line x1={124} y1={72} x2={140} y2={88} stroke={palette.orange500} strokeWidth={6} strokeLinecap="round" />
          </G>
        );
      }
      case 'complete-code': {
        const t = cat.dev;
        return (
          <G>
            <Rect x={20} y={12} width={120} height={76} rx={10} fill={code} />
            <Rect x={32} y={26} width={40} height={7} rx={3.5} fill={t.fg} />
            <Rect x={78} y={26} width={30} height={7} rx={3.5} fill={codeLine} />
            <Rect x={44} y={43} width={26} height={7} rx={3.5} fill={codeLine} />
            <Rect x={76} y={39} width={40} height={15} rx={4} fill="none" stroke={palette.orange500} strokeWidth={2.5} strokeDasharray="5 4" />
            <Rect x={44} y={62} width={56} height={7} rx={3.5} fill={codeLine} />
          </G>
        );
      }
      case 'memory': {
        const t = cat.ai;
        return (
          <G>
            {[0, 1].map((r) =>
              [0, 1, 2].map((col) => {
                const open = (r === 0 && col === 0) || (r === 1 && col === 2);
                return (
                  <G key={`${r}${col}`} transform={`translate(${26 + col * 38} ${12 + r * 40})`}>
                    <Rect width={32} height={34} rx={7} fill={open ? surface : t.fg} stroke={open ? t.ink : 'none'} strokeWidth={2} />
                    {open ? <Circle cx={16} cy={17} r={7} fill={palette.orange500} /> : <Rect x={11} y={12} width={10} height={10} rx={2} fill={t.soft} opacity={0.5} />}
                  </G>
                );
              }),
            )}
          </G>
        );
      }
      case 'lightning': {
        const t = cat.career;
        return (
          <G>
            <Circle cx={80} cy={52} r={34} fill="none" stroke={line} strokeWidth={6} />
            <Path d="M80 18 A34 34 0 0 1 113 44" fill="none" stroke={t.fg} strokeWidth={6} strokeLinecap="round" />
            <Path d="M84 30 L66 56 H80 L74 76 L96 48 H82 Z" fill={palette.orange500} />
          </G>
        );
      }
      case 'network': {
        const t = cat.infra;
        const nodes = [
          [34, 26],
          [126, 26],
          [34, 78],
          [126, 78],
        ];
        return (
          <G>
            {nodes.map(([x, y], i) => (
              <Line key={i} x1={80} y1={52} x2={x} y2={y} stroke={t.fg} strokeWidth={3} strokeDasharray={i === 3 ? '3 5' : undefined} />
            ))}
            <Rect x={66} y={40} width={28} height={24} rx={6} fill={t.fg} />
            <Circle cx={80} cy={52} r={4} fill={surface} />
            {nodes.map(([x, y], i) => (
              <Circle key={`n${i}`} cx={x} cy={y} r={10} fill={surface} stroke={t.ink} strokeWidth={2.5} />
            ))}
            <Circle cx={126} cy={78} r={4} fill={palette.orange500} />
          </G>
        );
      }
      case 'detective': {
        const t = cat.security;
        return (
          <G>
            <Rect x={14} y={14} width={104} height={72} rx={8} fill={surface} stroke={line} strokeWidth={2} />
            {[0, 1, 2, 3].map((i) => (
              <G key={i}>
                <Rect x={24} y={26 + i * 14} width={18} height={5} rx={2.5} fill={line} />
                <Rect x={48} y={26 + i * 14} width={[50, 40, 56, 34][i]} height={5} rx={2.5} fill={i === 2 ? t.fg : line} />
              </G>
            ))}
            <Path d="M128 30 V80" stroke={t.ink} strokeWidth={3} strokeLinecap="round" />
            <Path d="M128 30 H148 L142 38 L148 46 H128 Z" fill={palette.orange500} />
          </G>
        );
      }
      case 'ui-builder': {
        const t = cat.design;
        return (
          <G>
            <Rect x={50} y={6} width={60} height={88} rx={10} fill={surface} stroke={t.ink} strokeWidth={2.5} />
            <Rect x={58} y={16} width={44} height={8} rx={3} fill={line} />
            <Rect x={58} y={30} width={44} height={24} rx={4} fill={t.soft} />
            <Rect x={58} y={60} width={44} height={10} rx={3} fill="none" stroke={palette.orange500} strokeWidth={2} strokeDasharray="4 3" />
            <Rect x={58} y={76} width={44} height={10} rx={3} fill={t.fg} />
            <Rect x={118} y={52} width={34} height={10} rx={3} fill={palette.orange500} transform="rotate(-8 135 57)" />
          </G>
        );
      }
      case 'database': {
        const t = cat.data;
        const table = (x: number, y: number, keyRow: number) => (
          <G transform={`translate(${x} ${y})`}>
            <Rect width={52} height={60} rx={6} fill={surface} stroke={t.ink} strokeWidth={2} />
            <Rect width={52} height={14} rx={6} fill={t.fg} />
            {[0, 1, 2].map((r) => (
              <G key={r}>
                {r === keyRow ? <Circle cx={10} cy={24 + r * 13} r={3.5} fill={palette.orange500} /> : null}
                <Rect x={18} y={22 + r * 13} width={26} height={5} rx={2.5} fill={line} />
              </G>
            ))}
          </G>
        );
        return (
          <G>
            {table(16, 20, 0)}
            {table(92, 20, 1)}
            <Path d="M68 46 C80 46 80 59 92 59" fill="none" stroke={palette.orange500} strokeWidth={2.5} />
          </G>
        );
      }
      case 'binary': {
        const t = cat.infra;
        const lit = [true, false, true, true];
        return (
          <G>
            {lit.map((on, i) => (
              <G key={i} transform={`translate(${22 + i * 31} 22)`}>
                <Circle cx={12} cy={16} r={13} fill={on ? palette.orange500 : surface} stroke={on ? palette.orange500 : t.ink} strokeWidth={2} />
                <Rect x={6} y={31} width={12} height={8} rx={2} fill={t.fg} />
                <Rect x={4} y={48} width={16} height={10} rx={3} fill={on ? t.ink : line} />
              </G>
            ))}
          </G>
        );
      }
      case 'trace': {
        const t = cat.dev;
        return (
          <G>
            <Rect x={14} y={12} width={92} height={76} rx={10} fill={code} />
            {[0, 1, 2, 3].map((i) => (
              <G key={i}>
                {i === 1 ? <Rect x={14} y={21 + i * 15} width={92} height={13} fill={t.fg} opacity={0.3} /> : null}
                <Rect x={24} y={25 + i * 15} width={[44, 58, 36, 50][i]} height={6} rx={3} fill={i === 1 ? t.fg : codeLine} />
              </G>
            ))}
            <Rect x={114} y={30} width={34} height={40} rx={8} fill={surface} stroke={t.ink} strokeWidth={2} />
            <Rect x={122} y={40} width={18} height={6} rx={3} fill={line} />
            <Rect x={122} y={52} width={18} height={8} rx={3} fill={palette.orange500} />
            <Path d="M106 42 H114" stroke={palette.orange500} strokeWidth={2.5} strokeLinecap="round" />
          </G>
        );
      }
      case 'ai-review': {
        const t = cat.ai;
        return (
          <G>
            <Rect x={16} y={14} width={86} height={32} rx={10} fill={t.soft} />
            <Rect x={28} y={24} width={52} height={5} rx={2.5} fill={t.ink} opacity={0.5} />
            <Rect x={28} y={33} width={36} height={5} rx={2.5} fill={t.ink} opacity={0.5} />
            <Rect x={52} y={54} width={92} height={34} rx={10} fill={surface} stroke={t.fg} strokeWidth={2} />
            <Rect x={64} y={65} width={46} height={5} rx={2.5} fill={line} />
            <Rect x={64} y={74} width={58} height={5} rx={2.5} fill={line} />
            <Path d="M130 56 L144 80 H116 Z" fill={palette.orange500} transform="translate(0 -18)" />
            <Rect x={129} y={47} width={2} height={8} fill={code} />
          </G>
        );
      }
    }
  })();

  return (
    <Svg width={width} height={height} viewBox="0 0 160 100" opacity={muted ? 0.55 : 1}>
      {art}
    </Svg>
  );
}
