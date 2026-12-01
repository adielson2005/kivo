/** Brinquedos desenhados para a prateleira e o saco do Noel (viewBox 40×40). */
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';

import { useNatal } from './kit';

export type ToyName =
  | 'urso'
  | 'bola'
  | 'trem'
  | 'boneca'
  | 'robo'
  | 'piao'
  | 'carrinho'
  | 'pipa'
  | 'livro'
  | 'tambor'
  | 'bicicleta'
  | 'jogo'
  | 'patins'
  | 'violao'
  | 'tinta';

export function ToyIcon({ toy, size = 40 }: { toy: string; size?: number }) {
  const n = useNatal();
  const ink = '#2A2A33';
  const art = (() => {
    switch (toy as ToyName) {
      case 'urso':
        return (
          <G>
            <Circle cx={11} cy={10} r={5} fill={n.wood} />
            <Circle cx={29} cy={10} r={5} fill={n.wood} />
            <Circle cx={20} cy={20} r={12} fill={n.wood} />
            <Ellipse cx={20} cy={24} rx={6} ry={4.5} fill="#E8C9A6" />
            <Circle cx={15.5} cy={17} r={1.6} fill={ink} />
            <Circle cx={24.5} cy={17} r={1.6} fill={ink} />
            <Circle cx={20} cy={22.5} r={1.8} fill={ink} />
          </G>
        );
      case 'bola':
        return (
          <G>
            <Circle cx={20} cy={20} r={14} fill={n.red} />
            <Path d="M6 20 H34" stroke={n.snow} strokeWidth={4} />
            <Circle cx={20} cy={20} r={4} fill={n.gold} />
          </G>
        );
      case 'trem':
        return (
          <G>
            <Rect x={5} y={14} width={20} height={14} rx={2} fill={n.red} />
            <Rect x={20} y={8} width={12} height={20} rx={2} fill={n.redDeep} />
            <Rect x={23} y={11} width={6} height={6} fill={n.sky} />
            <Rect x={8} y={8} width={4} height={6} fill={ink} />
            <Circle cx={11} cy={31} r={4} fill={ink} />
            <Circle cx={26} cy={31} r={4} fill={ink} />
          </G>
        );
      case 'boneca':
        return (
          <G>
            <Circle cx={20} cy={11} r={7} fill="#F2C9A0" />
            <Path d="M13 10 Q20 0 27 10 L27 7 Q20 2 13 7 Z" fill={n.wood} />
            <Path d="M12 36 L16 18 H24 L28 36 Z" fill={n.red} />
            <Circle cx={17.5} cy={11} r={1.2} fill={ink} />
            <Circle cx={22.5} cy={11} r={1.2} fill={ink} />
          </G>
        );
      case 'robo':
        return (
          <G>
            <Line x1={20} y1={2} x2={20} y2={8} stroke={ink} strokeWidth={2} />
            <Circle cx={20} cy={3} r={2} fill={n.red} />
            <Rect x={9} y={8} width={22} height={16} rx={3} fill="#9AA4B5" />
            <Circle cx={15} cy={16} r={2.5} fill={n.gold} />
            <Circle cx={25} cy={16} r={2.5} fill={n.gold} />
            <Rect x={12} y={26} width={16} height={11} rx={2} fill="#7B8597" />
          </G>
        );
      case 'piao':
        return (
          <G>
            <Rect x={18.5} y={3} width={3} height={8} fill={n.wood} />
            <Path d="M6 14 Q20 6 34 14 L20 37 Z" fill={n.blue} />
            <Path d="M7 14 Q20 20 33 14" stroke={n.gold} strokeWidth={3} fill="none" />
          </G>
        );
      case 'carrinho':
        return (
          <G>
            <Path d="M4 26 V20 L10 18 L14 11 H26 L31 18 L36 20 V26 Z" fill={n.blue} />
            <Rect x={16} y={13} width={9} height={5} fill={n.sky} />
            <Circle cx={12} cy={28} r={4} fill={ink} />
            <Circle cx={28} cy={28} r={4} fill={ink} />
          </G>
        );
      case 'pipa':
        return (
          <G>
            <Path d="M20 2 L33 16 L20 30 L7 16 Z" fill={n.gold} />
            <Path d="M20 2 L20 30 M7 16 H33" stroke={n.redDeep} strokeWidth={1.5} />
            <Path d="M20 30 Q16 34 20 36 Q24 38 20 40" stroke={ink} strokeWidth={1.2} fill="none" />
          </G>
        );
      case 'livro':
        return (
          <G>
            <Rect x={7} y={6} width={26} height={28} rx={2} fill={n.green} />
            <Rect x={7} y={6} width={5} height={28} fill={n.greenDeep} />
            <Rect x={16} y={12} width={13} height={3} rx={1.5} fill={n.gold} />
            <Rect x={16} y={18} width={9} height={2.5} rx={1.2} fill={n.snow} />
          </G>
        );
      case 'tambor':
        return (
          <G>
            <Rect x={7} y={14} width={26} height={18} fill={n.red} />
            <Ellipse cx={20} cy={14} rx={13} ry={5} fill={n.snow} />
            <Ellipse cx={20} cy={32} rx={13} ry={4} fill={n.redDeep} />
            <Path d="M7 16 L14 30 L20 16 L26 30 L33 16" stroke={n.gold} strokeWidth={2} fill="none" />
            <Line x1={10} y1={4} x2={18} y2={12} stroke={n.wood} strokeWidth={2.5} strokeLinecap="round" />
          </G>
        );
      case 'bicicleta':
        return (
          <G>
            <Circle cx={10} cy={26} r={7} fill="none" stroke={ink} strokeWidth={2.5} />
            <Circle cx={30} cy={26} r={7} fill="none" stroke={ink} strokeWidth={2.5} />
            <Path d="M10 26 L17 14 H27 L30 26 M17 14 L21 26 L27 14" stroke={n.red} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
            <Path d="M15 11 H20" stroke={ink} strokeWidth={2.5} strokeLinecap="round" />
          </G>
        );
      case 'jogo':
        return (
          <G>
            <Rect x={4} y={12} width={32} height={18} rx={9} fill="#3C3F58" />
            <Path d="M11 21 H17 M14 18 V24" stroke={n.snow} strokeWidth={2} />
            <Circle cx={26} cy={19} r={2} fill={n.red} />
            <Circle cx={30} cy={23} r={2} fill={n.gold} />
          </G>
        );
      case 'patins':
        return (
          <G>
            <Path d="M10 6 H20 V20 L32 22 Q34 23 34 26 V28 H8 V8 Z" fill={n.blue} />
            <Rect x={8} y={28} width={26} height={2.5} fill="#9AA4B5" />
            <Circle cx={13} cy={34} r={3} fill={n.gold} />
            <Circle cx={29} cy={34} r={3} fill={n.gold} />
          </G>
        );
      case 'violao':
        return (
          <G>
            <Rect x={26} y={2} width={4} height={18} fill={n.wood} transform="rotate(35 28 11)" />
            <Circle cx={15} cy={27} r={10} fill={n.goldDeep} />
            <Circle cx={21} cy={19} r={7} fill={n.goldDeep} />
            <Circle cx={17} cy={24} r={3} fill={ink} />
          </G>
        );
      default:
        return (
          <G>
            <Rect x={6} y={8} width={28} height={26} rx={3} fill={n.snow} stroke="#C9CCD6" />
            <Circle cx={13} cy={16} r={3} fill={n.red} />
            <Circle cx={21} cy={14} r={3} fill={n.gold} />
            <Circle cx={28} cy={18} r={3} fill={n.blue} />
            <Circle cx={15} cy={25} r={3} fill={n.green} />
            <Path d="M24 34 L32 22" stroke={n.wood} strokeWidth={3} strokeLinecap="round" />
          </G>
        );
    }
  })();
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      {art}
    </Svg>
  );
}
