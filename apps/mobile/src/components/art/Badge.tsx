import {
  BookOpen,
  Bookmark,
  Bug,
  Compass,
  Flame,
  Footprints,
  ListOrdered,
  type LucideIcon,
  Route,
  Sprout,
  Trophy,
} from 'lucide-react-native';
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { BadgeGlyph, BadgeShape } from '@/domain/achievements';
import { useTheme } from '@/theme/ThemeProvider';
import type { CategoryKey } from '@/theme/tokens';

const glyphs: Record<BadgeGlyph, LucideIcon> = {
  footprints: Footprints,
  'list-ordered': ListOrdered,
  bug: Bug,
  'book-open': BookOpen,
  flame: Flame,
  compass: Compass,
  sprout: Sprout,
  trophy: Trophy,
  bookmark: Bookmark,
  route: Route,
};

type Props = {
  shape: BadgeShape;
  glyph: BadgeGlyph;
  category: CategoryKey;
  size?: number;
  locked?: boolean;
};

/** Medalha geométrica: forma por tipo, cor por área, ícone pelo feito. */
export function Badge({ shape, glyph, category, size = 64, locked = false }: Props) {
  const { c, tone, scheme } = useTheme();
  const t = tone(category);
  const fill = locked ? c.surfaceMuted : t.fg;
  // Bloqueada: neutra, mas com o contorno na cor da área — mantém personalidade sem parecer conquistada.
  const ring = t.soft;
  const lockedStroke = locked ? t.fg : undefined;
  const Icon = glyphs[glyph];

  const outline = (() => {
    switch (shape) {
      case 'hex':
        return <Path d="M50 4 L90 27 V73 L50 96 L10 73 V27 Z" fill={fill} stroke={ring} strokeWidth={6} strokeLinejoin="round" />;
      case 'shield':
        return <Path d="M50 4 L90 18 V50 C90 74 72 88 50 96 C28 88 10 74 10 50 V18 Z" fill={fill} stroke={ring} strokeWidth={6} strokeLinejoin="round" />;
      case 'diamond':
        return <Rect x={18} y={18} width={64} height={64} rx={14} transform="rotate(45 50 50)" fill={fill} stroke={ring} strokeWidth={6} />;
      default:
        return <Circle cx={50} cy={50} r={44} fill={fill} stroke={ring} strokeWidth={6} />;
    }
  })();

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        {outline}
        {!locked ? <Circle cx={78} cy={20} r={7} fill="#FF7A2F" stroke={c.surface} strokeWidth={3} /> : null}
      </Svg>
      {/* View posicionada: garante o ícone acima do SVG absoluto também na web. */}
      <View style={{ opacity: locked ? 0.7 : 1 }}>
        <Icon
          size={size * 0.38}
          color={locked ? (lockedStroke ?? c.textSubtle) : scheme === 'dark' || category === 'logic' ? '#0B1533' : '#FFFFFF'}
          strokeWidth={2.4}
        />
      </View>
    </View>
  );
}
