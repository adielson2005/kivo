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
      case 'robot': {
        const t = cat.logic;
        return (
          <G>
            {[0, 1, 2, 3].map((x) =>
              [0, 1, 2].map((y) => (
                <Rect key={`${x}-${y}`} x={24 + x * 28} y={10 + y * 28} width={24} height={24} rx={5} fill={x === 2 && y === 1 ? t.ink : surface} stroke={line} strokeWidth={1.5} />
              )),
            )}
            <Path d="M36 50 H64 V22 H120" fill="none" stroke={palette.orange500} strokeWidth={2.5} strokeDasharray="3 4" strokeLinecap="round" />
            <Circle cx={36} cy={50} r={9} fill={palette.orange500} />
            <Path d="M36 44 L40 52 H32 Z" fill={code} />
            <Path d="M116 14 V30 M116 14 H126 L122 18 L126 22 H116" stroke={t.ink} strokeWidth={2} fill={t.fg} strokeLinejoin="round" />
          </G>
        );
      }
      case 'gates': {
        const t = cat.logic;
        return (
          <G>
            <Path d="M14 32 H50 M14 68 H50 M98 50 H116" stroke={t.ink} strokeWidth={2.5} strokeLinecap="round" />
            <Path d="M50 22 H72 A28 28 0 0 1 72 78 H50 Z" fill={surface} stroke={t.ink} strokeWidth={2.5} />
            <Circle cx={14} cy={32} r={6} fill={palette.orange500} />
            <Circle cx={14} cy={68} r={6} fill={palette.orange500} />
            <Circle cx={132} cy={50} r={16} fill={palette.orange500} opacity={0.25} />
            <Circle cx={132} cy={50} r={10} fill={palette.orange500} />
          </G>
        );
      }
      case 'guess': {
        const t = cat.logic;
        return (
          <G>
            <Rect x={14} y={44} width={132} height={12} rx={6} fill={line} />
            <Rect x={78} y={44} width={34} height={12} rx={6} fill={t.fg} />
            <Path d="M80 30 V40 M110 30 V40" stroke={t.ink} strokeWidth={2.5} strokeLinecap="round" />
            <Circle cx={95} cy={50} r={4} fill={code} />
            <Rect x={56} y={66} width={48} height={26} rx={8} fill={surface} stroke={t.ink} strokeWidth={2} />
            <Rect x={68} y={76} width={24} height={6} rx={3} fill={palette.orange500} />
          </G>
        );
      }
      case 'sort': {
        const t = cat.logic;
        return (
          <G>
            {[30, 46, 62, 78].map((w, i) => (
              <G key={i}>
                <Rect x={30} y={14 + i * 19} width={100} height={14} rx={5} fill={surface} stroke={line} strokeWidth={1.5} />
                <Rect x={30} y={14 + i * 19} width={w + 20} height={14} rx={5} fill={i === 3 ? palette.orange500 : t.fg} />
              </G>
            ))}
            <Path d="M140 30 V70 M134 36 L140 30 L146 36 M134 64 L140 70 L146 64" stroke={t.ink} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </G>
        );
      }
      case 'pattern': {
        const t = cat.logic;
        return (
          <G>
            {[0, 1, 2].map((i) => (
              <Rect key={i} x={14 + i * 34} y={34} width={28} height={28} rx={7} fill={surface} stroke={t.ink} strokeWidth={2} />
            ))}
            <Path d="M28 42 L36 54 H20 Z" fill={t.fg} />
            <Rect x={56} y={42} width={12} height={12} rx={2} fill={t.fg} />
            <Path d="M96 42 L104 54 H88 Z" fill={t.fg} />
            <Rect x={118} y={34} width={28} height={28} rx={7} fill={palette.orange500} opacity={0.2} stroke={palette.orange500} strokeWidth={2} strokeDasharray="4 3" />
            <Rect x={126} y={46} width={12} height={4} rx={2} fill={palette.orange500} />
          </G>
        );
      }
      case 'hanoi': {
        const t = cat.logic;
        return (
          <G>
            <Rect x={12} y={84} width={136} height={6} rx={3} fill={t.ink} />
            {[34, 80, 126].map((x) => (
              <Rect key={x} x={x - 2.5} y={26} width={5} height={58} rx={2.5} fill={line} />
            ))}
            <Rect x={12} y={72} width={44} height={12} rx={5} fill={t.fg} />
            <Rect x={18} y={60} width={32} height={12} rx={5} fill={palette.orange500} />
            <Rect x={110} y={72} width={32} height={12} rx={5} fill={t.ink} opacity={0.4} />
            <Rect x={68} y={30} width={24} height={12} rx={5} fill={code} />
          </G>
        );
      }
      case 'graph': {
        const t = cat.data;
        const pts = [
          [20, 50],
          [64, 18],
          [64, 82],
          [104, 50],
          [140, 50],
        ];
        const lines = [
          [0, 1, false],
          [0, 2, true],
          [2, 1, true],
          [1, 3, true],
          [2, 3, false],
          [3, 4, true],
        ] as const;
        return (
          <G>
            {lines.map(([a, b, on], i) => (
              <Line key={i} x1={pts[a][0]} y1={pts[a][1]} x2={pts[b][0]} y2={pts[b][1]} stroke={on ? palette.orange500 : line} strokeWidth={on ? 4 : 2.5} strokeLinecap="round" />
            ))}
            {pts.map(([x, y], i) => (
              <Circle key={i} cx={x} cy={y} r={9} fill={i === 0 || i === 4 ? t.fg : surface} stroke={t.ink} strokeWidth={2} />
            ))}
          </G>
        );
      }
      case 'cipher': {
        const t = cat.security;
        return (
          <G>
            <Rect x={14} y={16} width={84} height={30} rx={8} fill={code} />
            {[0, 1, 2, 3].map((i) => (
              <Rect key={i} x={24 + i * 18} y={27} width={12} height={8} rx={2} fill={i === 1 ? palette.orange500 : codeLine} />
            ))}
            <Rect x={14} y={58} width={84} height={30} rx={8} fill={surface} stroke={t.ink} strokeWidth={2} />
            {[0, 1, 2, 3].map((i) => (
              <Rect key={i} x={24 + i * 18} y={69} width={12} height={8} rx={2} fill={t.fg} />
            ))}
            <Circle cx={126} cy={52} r={20} fill={surface} stroke={t.ink} strokeWidth={2.5} />
            <Circle cx={126} cy={52} r={6} fill={palette.orange500} />
            <Path d="M126 32 V40 M146 52 H138 M126 72 V64 M106 52 H114" stroke={t.ink} strokeWidth={2.5} strokeLinecap="round" />
          </G>
        );
      }
      case 'rgb': {
        return (
          <G opacity={0.92}>
            <Circle cx={64} cy={40} r={26} fill="#E5484D" opacity={0.85} />
            <Circle cx={96} cy={40} r={26} fill="#30A46C" opacity={0.85} />
            <Circle cx={80} cy={66} r={26} fill="#3E63DD" opacity={0.85} />
          </G>
        );
      }
      case 'password': {
        const t = cat.security;
        return (
          <G>
            <Rect x={46} y={40} width={68} height={50} rx={10} fill={t.fg} />
            <Path d="M60 40 V30 a20 20 0 0 1 40 0 V40" stroke={t.ink} strokeWidth={5} fill="none" />
            {[0, 1, 2, 3].map((i) => (
              <Circle key={i} cx={62 + i * 12} cy={64} r={4} fill={surface} />
            ))}
            {[0, 1, 2, 3].map((i) => (
              <Rect key={`b${i}`} x={46 + i * 18} y={94} width={14} height={4} rx={2} fill={i < 3 ? palette.orange500 : line} />
            ))}
          </G>
        );
      }
      case 'phishing': {
        const t = cat.security;
        return (
          <G>
            <Rect x={22} y={18} width={92} height={64} rx={10} fill={surface} stroke={t.ink} strokeWidth={2} />
            <Path d="M22 26 L68 54 L114 26" stroke={t.ink} strokeWidth={2} fill="none" />
            <Circle cx={118} cy={70} r={20} fill={palette.orange500} />
            <Path d="M118 58 V72 M118 78 V80" stroke={surface} strokeWidth={4} strokeLinecap="round" />
          </G>
        );
      }
      case 'stack': {
        const t = cat.logic;
        return (
          <G>
            {[0, 1, 2].map((i) => (
              <Rect key={i} x={24} y={70 - i * 18} width={52} height={14} rx={5} fill={i === 2 ? palette.orange500 : t.fg} />
            ))}
            <Path d="M50 22 V12 M44 18 L50 12 L56 18" stroke={t.ink} strokeWidth={2.5} fill="none" strokeLinecap="round" />
            {[0, 1, 2].map((i) => (
              <Rect key={`q${i}`} x={88 + i * 20} y={56} width={16} height={28} rx={5} fill={i === 0 ? palette.orange500 : t.soft} stroke={t.ink} strokeWidth={2} />
            ))}
            <Path d="M86 44 H140 M134 38 L140 44 L134 50" stroke={t.ink} strokeWidth={2.5} fill="none" strokeLinecap="round" />
          </G>
        );
      }
      case 'flow': {
        const t = cat.logic;
        return (
          <G>
            <Rect x={58} y={8} width={44} height={16} rx={8} fill={t.fg} />
            <Path d="M80 24 V34" stroke={t.ink} strokeWidth={2.5} />
            <Path d="M80 34 L100 50 L80 66 L60 50 Z" fill={surface} stroke={t.ink} strokeWidth={2.5} />
            <Path d="M60 50 H34 V76 M100 50 H126 V76" stroke={t.ink} strokeWidth={2.5} fill="none" />
            <Rect x={16} y={76} width={36} height={16} rx={5} fill={t.soft} stroke={t.ink} strokeWidth={2} />
            <Rect x={108} y={76} width={36} height={16} rx={5} fill={palette.orange500} />
          </G>
        );
      }
      case 'pixels': {
        const t = cat.design;
        const rows = ['01010', '11111', '11111', '01110', '00100'];
        return (
          <G>
            {rows.map((row, r) =>
              Array.from(row).map((bit, col) => (
                <Rect key={`${r}-${col}`} x={52 + col * 12} y={18 + r * 13} width={11} height={12} rx={2} fill={bit === '1' ? t.fg : line} />
              )),
            )}
            <Rect x={20} y={20} width={22} height={5} rx={2.5} fill={t.ink} opacity={0.5} />
            <Rect x={20} y={33} width={22} height={5} rx={2.5} fill={t.ink} opacity={0.5} />
            <Rect x={20} y={46} width={22} height={5} rx={2.5} fill={t.ink} opacity={0.5} />
          </G>
        );
      }
      case 'terminal': {
        const t = cat.infra;
        return (
          <G>
            <Rect x={18} y={14} width={124} height={72} rx={10} fill={code} />
            <Path d="M30 34 L40 42 L30 50" stroke={t.fg} strokeWidth={3} fill="none" strokeLinecap="round" />
            <Rect x={46} y={39} width={40} height={6} rx={3} fill={codeLine} />
            <Rect x={30} y={60} width={26} height={6} rx={3} fill={t.fg} />
            <Rect x={62} y={60} width={34} height={6} rx={3} fill={codeLine} />
            <Rect x={102} y={60} width={10} height={10} fill={palette.orange500} />
          </G>
        );
      }
      case 'types': {
        const t = cat.dev;
        return (
          <G>
            {['42', '"a"', '[ ]'].map((_, i) => (
              <Rect key={i} x={16 + i * 46} y={18} width={38} height={24} rx={6} fill={code} />
            ))}
            {[0, 1, 2].map((i) => (
              <Rect key={`t${i}`} x={24 + i * 46} y={27} width={22} height={6} rx={3} fill={i === 1 ? palette.orange500 : t.fg} />
            ))}
            {[0, 1, 2].map((i) => (
              <Path key={`b${i}`} d={`M${18 + i * 46} 60 h34 l-4 26 h-26 Z`} fill={i === 1 ? t.fg : t.soft} stroke={t.ink} strokeWidth={2} />
            ))}
          </G>
        );
      }
      case 'bst': {
        const t = cat.data;
        const nodes = [
          [80, 18],
          [46, 50],
          [114, 50],
          [28, 82],
          [64, 82],
        ];
        return (
          <G>
            <Path d="M80 18 L46 50 M80 18 L114 50 M46 50 L28 82 M46 50 L64 82" stroke={t.ink} strokeWidth={2.5} />
            <Path d="M114 50 L132 82" stroke={t.ink} strokeWidth={2.5} strokeDasharray="3 5" />
            {nodes.map(([x, y], i) => (
              <Circle key={i} cx={x} cy={y} r={11} fill={i === 0 ? t.fg : surface} stroke={t.ink} strokeWidth={2.5} />
            ))}
            <Circle cx={132} cy={82} r={11} fill={palette.orange500} />
          </G>
        );
      }
      case 'states': {
        const t = cat.logic;
        return (
          <G>
            <Circle cx={34} cy={50} r={18} fill={t.soft} stroke={t.ink} strokeWidth={2.5} />
            <Circle cx={80} cy={50} r={18} fill={t.fg} />
            <Circle cx={126} cy={50} r={18} fill={palette.orange500} />
            <Path d="M52 50 H60 M56 46 L60 50 L56 54 M98 50 H106 M102 46 L106 50 L102 54" stroke={t.ink} strokeWidth={2.5} fill="none" strokeLinecap="round" />
            <Path d="M126 32 C 110 6, 50 6, 34 32" stroke={t.ink} strokeWidth={2} fill="none" strokeDasharray="3 5" />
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
