/**
 * Personagens das aventuras de Natal, desenhados em SVG: Papai Noel, Mamãe Noel, o elfo Faísca,
 * a rena Estrela, o Barão Glitch, os vírus da batalha, os robôs de neve da defesa, o trenó e a
 * árvore da vila. Tudo original, feito para o app.
 */
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Polygon, Rect } from 'react-native-svg';

import { MascotHead } from '@/components/mascot/Mascot';
import type { EnemyKind, Speaker } from '@/domain/games/natal/batalha';

const SKIN = '#F6C9A8';
const RED = '#D62839';
const RED_DEEP = '#9E1B2B';
const GREEN = '#1F8A4C';
const GREEN_DEEP = '#146236';
const GOLD = '#F2B33D';
const SNOW = '#FFFFFF';
const ICE = '#BFE6FF';
const ICE_DEEP = '#7CC4F0';
const BROWN = '#8B5A3C';
const BROWN_DEEP = '#5E3B26';
const INK = '#1B2A4A';
const GLITCH = '#8C5CF6';
const CYAN = '#3DE0F5';

export const SPEAKER_NAMES: Record<Speaker, string> = {
  noel: 'Papai Noel',
  mamae: 'Mamãe Noel',
  elfo: 'Faísca, o elfo',
  rena: 'Estrela, a rena',
  kivo: 'Kivo',
  glitch: 'Barão Glitch',
};

export const SPEAKER_COLORS: Record<Speaker, string> = {
  noel: RED,
  mamae: '#C2477A',
  elfo: GREEN,
  rena: BROWN,
  kivo: '#2F6BFF',
  glitch: GLITCH,
};

function Santa() {
  return (
    <G>
      <Circle cx={32} cy={34} r={15} fill={SKIN} />
      <Path d="M15 36 Q18 60 32 60 Q46 60 49 36 Q44 44 32 44 Q20 44 15 36 Z" fill={SNOW} />
      <Path d="M24 44 Q32 40 40 44 Q36 47 32 45 Q28 47 24 44 Z" fill={SNOW} stroke="#E4E9F2" strokeWidth={1} />
      <Circle cx={26} cy={33} r={2} fill={INK} />
      <Circle cx={38} cy={33} r={2} fill={INK} />
      <Circle cx={32} cy={38} r={3} fill="#F08A7A" />
      <Circle cx={22} cy={38} r={2.5} fill="#F4A3A3" opacity={0.7} />
      <Circle cx={42} cy={38} r={2.5} fill="#F4A3A3" opacity={0.7} />
      <Path d="M16 26 Q20 6 40 8 Q52 10 54 22 L48 24 Q44 16 36 15 Q42 20 46 26 Z" fill={RED} />
      <Rect x={14} y={22} width={36} height={8} rx={4} fill={SNOW} />
      <Circle cx={53} cy={23} r={5} fill={SNOW} />
    </G>
  );
}

function Mamae() {
  return (
    <G>
      <Circle cx={32} cy={18} r={8} fill="#F1F1F1" />
      <Circle cx={32} cy={35} r={16} fill={SKIN} />
      <Path d="M16 34 Q16 16 32 16 Q48 16 48 34 Q44 24 32 24 Q20 24 16 34 Z" fill="#F1F1F1" />
      <Circle cx={26} cy={35} r={4.5} fill="none" stroke={INK} strokeWidth={1.4} />
      <Circle cx={38} cy={35} r={4.5} fill="none" stroke={INK} strokeWidth={1.4} />
      <Path d="M30.5 35 L33.5 35" stroke={INK} strokeWidth={1.4} />
      <Circle cx={26} cy={35} r={1.6} fill={INK} />
      <Circle cx={38} cy={35} r={1.6} fill={INK} />
      <Path d="M27 44 Q32 48 37 44" stroke="#B5524F" strokeWidth={2} fill="none" strokeLinecap="round" />
      <Circle cx={21} cy={41} r={2.5} fill="#F4A3A3" opacity={0.7} />
      <Circle cx={43} cy={41} r={2.5} fill="#F4A3A3" opacity={0.7} />
      <Path d="M18 22 Q32 12 46 22" stroke="#C2477A" strokeWidth={4} fill="none" strokeLinecap="round" />
      <Path d="M14 56 Q32 50 50 56 L50 64 L14 64 Z" fill={RED} />
    </G>
  );
}

function Elf() {
  return (
    <G>
      <Path d="M14 34 L4 26 L16 30 Z" fill={SKIN} />
      <Path d="M50 34 L60 26 L48 30 Z" fill={SKIN} />
      <Circle cx={32} cy={36} r={15} fill={SKIN} />
      <Circle cx={26} cy={35} r={2} fill={INK} />
      <Circle cx={38} cy={35} r={2} fill={INK} />
      <Path d="M26 42 Q32 47 38 42" stroke="#B5524F" strokeWidth={2} fill="none" strokeLinecap="round" />
      <Circle cx={22} cy={40} r={2.3} fill="#F4A3A3" opacity={0.7} />
      <Circle cx={42} cy={40} r={2.3} fill="#F4A3A3" opacity={0.7} />
      <Path d="M17 28 Q22 6 46 4 Q36 14 47 28 Z" fill={GREEN} />
      <Rect x={15} y={25} width={34} height={6} rx={3} fill={RED} />
      <Circle cx={46} cy={5} r={3.5} fill={GOLD} />
      {/* fone de elfo da informática */}
      <Path d="M17 34 Q17 20 32 20" stroke={INK} strokeWidth={2} fill="none" />
      <Rect x={13} y={32} width={6} height={9} rx={3} fill={INK} />
      <Path d="M16 41 Q18 48 26 48" stroke={INK} strokeWidth={1.6} fill="none" />
      <Circle cx={27} cy={48} r={1.8} fill={GOLD} />
      <Path d="M18 56 Q32 50 46 56 L46 64 L18 64 Z" fill={GREEN_DEEP} />
    </G>
  );
}

function ReindeerHead() {
  return (
    <G>
      <Path d="M20 22 L14 6 M14 12 L8 8 M17 16 L10 16" stroke={BROWN_DEEP} strokeWidth={3} strokeLinecap="round" />
      <Path d="M44 22 L50 6 M50 12 L56 8 M47 16 L54 16" stroke={BROWN_DEEP} strokeWidth={3} strokeLinecap="round" />
      <Ellipse cx={16} cy={28} rx={6} ry={3.5} fill={BROWN} transform="rotate(-25 16 28)" />
      <Ellipse cx={48} cy={28} rx={6} ry={3.5} fill={BROWN} transform="rotate(25 48 28)" />
      <Ellipse cx={32} cy={36} rx={14} ry={16} fill={BROWN} />
      <Ellipse cx={32} cy={46} rx={10} ry={8} fill="#C79A72" />
      <Circle cx={32} cy={42} r={4.5} fill={RED_DEEP} />
      <Circle cx={31} cy={41} r={1.4} fill={SNOW} opacity={0.7} />
      <Circle cx={26} cy={32} r={2.3} fill={INK} />
      <Circle cx={38} cy={32} r={2.3} fill={INK} />
      <Circle cx={26.8} cy={31.2} r={0.8} fill={SNOW} />
      <Circle cx={38.8} cy={31.2} r={0.8} fill={SNOW} />
      <Polygon points="32,20 33.5,24 37.5,24 34.3,26.4 35.5,30 32,27.8 28.5,30 29.7,26.4 26.5,24 30.5,24" fill={GOLD} />
      <Path d="M20 56 Q32 52 44 56 L44 64 L20 64 Z" fill={RED} />
      <Circle cx={32} cy={58} r={3} fill={GOLD} />
    </G>
  );
}

/** Barão Glitch: boneco de neve feito de pixels congelados, de cartola. */
function GlitchHead() {
  return (
    <G>
      <Rect x={14} y={24} width={36} height={32} rx={4} fill={ICE} />
      <Rect x={18} y={28} width={8} height={8} fill={SNOW} opacity={0.7} />
      <Rect x={38} y={44} width={8} height={8} fill={ICE_DEEP} opacity={0.6} />
      <Rect x={22} y={34} width={6} height={6} fill="#E0234E" />
      <Rect x={36} y={34} width={6} height={6} fill="#E0234E" />
      <Rect x={30} y={40} width={10} height={4} fill="#F07A2F" />
      <Path d="M22 48 H26 V50 H30 V48 H34 V50 H38 V48 H42" stroke={INK} strokeWidth={2} fill="none" />
      <Rect x={18} y={4} width={28} height={18} fill={INK} />
      <Rect x={12} y={20} width={40} height={5} fill={INK} />
      <Rect x={18} y={15} width={28} height={3} fill={GLITCH} />
      <Rect x={8} y={30} width={4} height={3} fill={CYAN} />
      <Rect x={52} y={40} width={5} height={3} fill={GLITCH} />
      <Rect x={4} y={46} width={3} height={2} fill={GLITCH} />
    </G>
  );
}

/** Retrato redondo de quem fala nas cenas. */
export function Portrait({ who, size = 56 }: { who: Speaker; size?: number }) {
  if (who === 'kivo') {
    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: '#DCE7FF',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <MascotHead face="happy" size={size * 0.78} />
      </View>
    );
  }
  const bg = who === 'glitch' ? '#2A1F4D' : '#EAF2FB';
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Circle cx={32} cy={32} r={32} fill={bg} />
      <G>
        {who === 'noel' ? <Santa /> : null}
        {who === 'mamae' ? <Mamae /> : null}
        {who === 'elfo' ? <Elf /> : null}
        {who === 'rena' ? <ReindeerHead /> : null}
        {who === 'glitch' ? <GlitchHead /> : null}
      </G>
    </Svg>
  );
}

/** Os inimigos da batalha. `hidden`: o disfarce (carteiro, presente). */
export function EnemySprite({ kind, hidden = false, size = 64 }: { kind: EnemyKind; hidden?: boolean; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      {kind === 'verme' ? (
        <G>
          <Circle cx={14} cy={46} r={8} fill={ICE_DEEP} />
          <Circle cx={24} cy={42} r={9} fill={ICE} />
          <Circle cx={35} cy={38} r={10} fill={ICE_DEEP} />
          <Circle cx={46} cy={30} r={12} fill={ICE} />
          <Path d="M40 20 L38 12 M50 19 L54 11" stroke={CYAN} strokeWidth={2.5} strokeLinecap="round" />
          <Circle cx={42} cy={28} r={3} fill={SNOW} />
          <Circle cx={51} cy={28} r={3} fill={SNOW} />
          <Circle cx={43} cy={28.5} r={1.6} fill="#E0234E" />
          <Circle cx={52} cy={28.5} r={1.6} fill="#E0234E" />
          <Path d="M42 36 L44 34 L46 36 L48 34 L50 36" stroke={INK} strokeWidth={1.6} fill="none" />
          <Rect x={20} y={40} width={3} height={3} fill={SNOW} opacity={0.8} />
          <Rect x={32} y={36} width={3} height={3} fill={SNOW} opacity={0.8} />
        </G>
      ) : null}
      {kind === 'impostor' ? (
        <G>
          <Path d="M18 62 Q32 44 46 62 Z" fill={hidden ? GREEN_DEEP : '#3B2A55'} />
          <Path d="M14 30 L6 24 L16 27 Z" fill={SKIN} />
          <Path d="M50 30 L58 24 L48 27 Z" fill={SKIN} />
          <Circle cx={32} cy={32} r={14} fill={SKIN} />
          {hidden ? (
            <G>
              <Circle cx={27} cy={31} r={1.8} fill={INK} />
              <Circle cx={37} cy={31} r={1.8} fill={INK} />
              <Path d="M26 38 Q32 42 38 38" stroke="#B5524F" strokeWidth={1.8} fill="none" strokeLinecap="round" />
            </G>
          ) : (
            <G>
              <Rect x={20} y={27} width={24} height={8} rx={4} fill={INK} />
              <Circle cx={27} cy={31} r={2} fill="#E0234E" />
              <Circle cx={37} cy={31} r={2} fill="#E0234E" />
              <Path d="M25 40 Q32 36 39 40" stroke="#B5524F" strokeWidth={1.8} fill="none" strokeLinecap="round" />
            </G>
          )}
          <Path d="M18 24 Q24 4 46 6 Q36 14 46 24 Z" fill={hidden ? GREEN : '#3B2A55'} />
          <Rect x={16} y={22} width={32} height={5} rx={2.5} fill={hidden ? RED : GLITCH} />
          {/* carta (o golpe) */}
          <Rect x={42} y={44} width={16} height={12} rx={2} fill={SNOW} stroke="#C9D3E3" strokeWidth={1} />
          <Path d="M42 45 L50 51 L58 45" stroke="#C9D3E3" strokeWidth={1.2} fill="none" />
          {!hidden ? <Path d="M47 49 H53 M48 52 H52" stroke="#E0234E" strokeWidth={1.4} /> : null}
        </G>
      ) : null}
      {kind === 'troia' ? (
        hidden ? (
          <G>
            <Rect x={12} y={26} width={40} height={30} rx={4} fill={RED} />
            <Rect x={9} y={20} width={46} height={10} rx={3} fill={RED_DEEP} />
            <Rect x={29} y={20} width={6} height={36} fill={GOLD} />
            <Path d="M32 20 C24 10, 16 14, 22 20 Z M32 20 C40 10, 48 14, 42 20 Z" fill={GOLD} />
            <Path
              d="M28 38 Q28 33 32 33 Q36 33 36 37 Q36 40 32 41 L32 44"
              stroke={SNOW}
              strokeWidth={2.4}
              fill="none"
              strokeLinecap="round"
            />
            <Circle cx={32} cy={48} r={1.4} fill={SNOW} />
          </G>
        ) : (
          <G>
            {/* cavalo de pão de mel com vírus dentro */}
            <Path d="M14 54 L16 38 Q16 30 26 30 L40 30 L44 18 Q46 12 52 14 L56 22 Q54 26 50 26 L48 34 Q50 42 48 54" fill="#B9773F" />
            <Rect x={16} y={46} width={6} height={12} rx={2} fill="#B9773F" />
            <Rect x={40} y={46} width={6} height={12} rx={2} fill="#B9773F" />
            <Path d="M20 34 Q24 37 28 34 Q32 37 36 34 Q40 37 44 34" stroke={SNOW} strokeWidth={1.8} fill="none" />
            <Circle cx={50} cy={19} r={1.8} fill="#E0234E" />
            <Rect x={22} y={38} width={18} height={8} rx={2} fill={INK} />
            <Rect x={24} y={40} width={3} height={3} fill={CYAN} />
            <Rect x={30} y={41} width={3} height={3} fill="#E0234E" />
            <Rect x={35} y={39} width={3} height={3} fill={CYAN} />
          </G>
        )
      ) : null}
      {kind === 'avalanche' ? (
        <G>
          <Circle cx={22} cy={42} r={12} fill={SNOW} stroke="#C9D3E3" strokeWidth={1.2} />
          <Circle cx={40} cy={40} r={14} fill={SNOW} stroke="#C9D3E3" strokeWidth={1.2} />
          <Circle cx={31} cy={24} r={11} fill={SNOW} stroke="#C9D3E3" strokeWidth={1.2} />
          <Path d="M2 18 H12 M4 30 H10 M2 50 H8" stroke={CYAN} strokeWidth={2.5} strokeLinecap="round" />
          <Path d="M8 15 L12 18 L8 21" stroke={CYAN} strokeWidth={2.5} fill="none" strokeLinecap="round" />
          <Circle cx={35} cy={38} r={2.2} fill={INK} />
          <Circle cx={45} cy={38} r={2.2} fill={INK} />
          <Path d="M34 46 Q40 43 46 46" stroke={INK} strokeWidth={1.8} fill="none" />
          <Path d="M29 22 L31 26 L27 26 Z M54 20 L60 14" stroke={GLITCH} strokeWidth={1.8} fill={GLITCH} />
        </G>
      ) : null}
      {kind === 'glitch' ? <GlitchBody /> : null}
    </Svg>
  );
}

function GlitchBody() {
  return (
    <G>
      <Rect x={12} y={38} width={40} height={24} rx={4} fill={ICE} />
      <Rect x={18} y={20} width={28} height={20} rx={3} fill={ICE} />
      <Rect x={22} y={26} width={5} height={5} fill="#E0234E" />
      <Rect x={37} y={26} width={5} height={5} fill="#E0234E" />
      <Rect x={30} y={31} width={8} height={3} fill="#F07A2F" />
      <Path d="M24 36 H28 V38 H32 V36 H36 V38 H40" stroke={INK} strokeWidth={1.6} fill="none" />
      <Rect x={20} y={4} width={24} height={14} fill={INK} />
      <Rect x={14} y={17} width={36} height={4} fill={INK} />
      <Rect x={20} y={13} width={24} height={2.5} fill={GLITCH} />
      <Rect x={29} y={44} width={6} height={6} fill={INK} />
      <Rect x={29} y={53} width={6} height={6} fill={INK} />
      <Path d="M12 44 L2 34 M52 44 L62 34" stroke={BROWN_DEEP} strokeWidth={3} strokeLinecap="round" />
      <Rect x={4} y={22} width={6} height={3} fill={CYAN} />
      <Rect x={54} y={50} width={6} height={3} fill={GLITCH} />
      <Rect x={2} y={56} width={4} height={2} fill={GLITCH} />
      <Rect x={56} y={8} width={4} height={4} fill={CYAN} />
    </G>
  );
}

/* ---------- Cerco à Vila do Noel ---------- */

export type SnowBotKind = 'boneco' | 'pinguim' | 'blindado' | 'colosso';

/** Os robôs de neve do Barão Glitch. */
export function SnowBot({ kind, size = 40 }: { kind: SnowBotKind; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      {kind === 'boneco' ? (
        <G>
          <Circle cx={32} cy={46} r={15} fill={SNOW} stroke="#C9D3E3" strokeWidth={1.5} />
          <Circle cx={32} cy={24} r={11} fill={SNOW} stroke="#C9D3E3" strokeWidth={1.5} />
          <Rect x={25} y={20} width={14} height={5} rx={2} fill={INK} />
          <Circle cx={29} cy={22.5} r={1.5} fill="#E0234E" />
          <Circle cx={35} cy={22.5} r={1.5} fill="#E0234E" />
          <Path d="M32 27 L40 29 L32 30 Z" fill="#F07A2F" />
          <Path d="M24 10 L32 4 L40 10" stroke={GLITCH} strokeWidth={2} fill="none" />
          <Circle cx={32} cy={42} r={2} fill={INK} />
          <Circle cx={32} cy={50} r={2} fill={INK} />
          <Path d="M17 42 L6 34 M47 42 L58 34" stroke={BROWN_DEEP} strokeWidth={2.5} strokeLinecap="round" />
        </G>
      ) : null}
      {kind === 'pinguim' ? (
        <G>
          <Ellipse cx={32} cy={38} rx={15} ry={20} fill={INK} />
          <Ellipse cx={32} cy={42} rx={10} ry={14} fill={SNOW} />
          <Circle cx={27} cy={28} r={3} fill={SNOW} />
          <Circle cx={37} cy={28} r={3} fill={SNOW} />
          <Circle cx={27.5} cy={28} r={1.5} fill="#E0234E" />
          <Circle cx={37.5} cy={28} r={1.5} fill="#E0234E" />
          <Path d="M29 33 L35 33 L32 37 Z" fill="#F2B33D" />
          <Path d="M18 60 H30 M34 60 H46" stroke={CYAN} strokeWidth={3} strokeLinecap="round" />
          <Path d="M6 30 H14 M4 38 H12" stroke={CYAN} strokeWidth={2} strokeLinecap="round" opacity={0.8} />
          <Rect x={24} y={14} width={16} height={4} rx={2} fill={GLITCH} />
        </G>
      ) : null}
      {kind === 'blindado' ? (
        <G>
          <Circle cx={32} cy={46} r={15} fill={SNOW} stroke="#C9D3E3" strokeWidth={1.5} />
          <Circle cx={32} cy={24} r={11} fill={SNOW} stroke="#C9D3E3" strokeWidth={1.5} />
          <Path d="M17 40 Q32 30 47 40 L47 54 Q32 62 17 54 Z" fill={ICE_DEEP} opacity={0.9} />
          <Path d="M21 14 Q32 6 43 14 L43 22 L21 22 Z" fill={ICE_DEEP} />
          <Rect x={24} y={22} width={16} height={4} fill={INK} />
          <Circle cx={29} cy={24} r={1.5} fill="#E0234E" />
          <Circle cx={35} cy={24} r={1.5} fill="#E0234E" />
          <Path d="M22 44 L26 48 M38 44 L42 48 M30 50 L34 54" stroke={SNOW} strokeWidth={1.8} strokeLinecap="round" />
          <Path d="M17 42 L4 36 M47 42 L60 36" stroke={ICE_DEEP} strokeWidth={4} strokeLinecap="round" />
        </G>
      ) : null}
      {kind === 'colosso' ? <GlitchBody /> : null}
    </Svg>
  );
}

/** Torre-elfo da defesa. `ammo` muda a cor do que ela segura. */
export function ElfTower({ size = 40, color = GREEN }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Rect x={10} y={44} width={44} height={16} rx={4} fill={BROWN} />
      <Rect x={10} y={44} width={44} height={5} rx={2} fill={SNOW} />
      <Path d="M18 46 Q32 34 46 46 Z" fill={GREEN_DEEP} />
      <Circle cx={32} cy={30} r={10} fill={SKIN} />
      <Path d="M22 30 L15 25 L23 27 Z M42 30 L49 25 L41 27 Z" fill={SKIN} />
      <Circle cx={28.5} cy={29} r={1.5} fill={INK} />
      <Circle cx={35.5} cy={29} r={1.5} fill={INK} />
      <Path d="M28.5 34 Q32 36.5 35.5 34" stroke="#B5524F" strokeWidth={1.5} fill="none" strokeLinecap="round" />
      <Path d="M22 24 Q26 6 44 4 Q36 12 42 24 Z" fill={GREEN} />
      <Rect x={21} y={21} width={22} height={4} rx={2} fill={RED} />
      <Circle cx={44} cy={5} r={3} fill={GOLD} />
      <Circle cx={48} cy={40} r={6} fill={color} stroke={SNOW} strokeWidth={1.5} />
    </Svg>
  );
}

/** Árvore da vila: as luzes acesas são as vidas. */
export function VillageTree({ lights, total, size = 48 }: { lights: number; total: number; size?: number }) {
  const spots = [
    [32, 16],
    [26, 26],
    [38, 30],
    [22, 40],
    [36, 42],
    [44, 48],
    [28, 50],
  ].slice(0, total);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Rect x={28} y={52} width={8} height={10} fill={BROWN} />
      <Polygon points="32,6 50,30 40,30 56,54 8,54 24,30 14,30" fill={GREEN} />
      <Polygon points="32,6 50,30 40,30 56,54 32,54" fill={GREEN_DEEP} opacity={0.35} />
      <Polygon points="32,0 34,5 39,5 35,8 36.5,13 32,10 27.5,13 29,8 25,5 30,5" fill={GOLD} />
      {spots.map(([x, y], i) => (
        <Circle key={i} cx={x} cy={y} r={3} fill={i < lights ? [RED, GOLD, CYAN][i % 3] : '#4A5568'} opacity={i < lights ? 1 : 0.6} />
      ))}
    </Svg>
  );
}

/** Trenó do Papai Noel com duas renas (cena final e fim do caminho da defesa). */
export function SleighTeam({ width = 160 }: { width?: number }) {
  return (
    <Svg width={width} height={width * 0.45} viewBox="0 0 160 72">
      {[0, 1].map((i) => (
        <G key={i} transform={`translate(${i * 36} 0)`}>
          <Ellipse cx={22} cy={40} rx={14} ry={8} fill={BROWN} />
          <Path d="M12 46 L10 58 M18 47 L18 58 M28 47 L30 58 M33 45 L36 56" stroke={BROWN_DEEP} strokeWidth={2.5} strokeLinecap="round" />
          <Path d="M8 38 Q4 30 6 24" stroke={BROWN} strokeWidth={6} strokeLinecap="round" fill="none" />
          <Ellipse cx={6} cy={22} rx={6} ry={4.5} fill={BROWN} />
          <Circle cx={1} cy={23} r={2} fill={i === 0 ? RED : INK} />
          <Path d="M7 18 L4 9 M4 13 L0 11 M9 18 L12 9 M12 13 L16 11" stroke={BROWN_DEEP} strokeWidth={1.8} strokeLinecap="round" />
          <Circle cx={22} cy={36} r={2} fill={GOLD} />
        </G>
      ))}
      <Path d="M58 38 L92 44" stroke={GOLD} strokeWidth={1.5} />
      <Path d="M88 30 L140 30 Q152 30 152 42 L148 52 L92 52 Q86 52 86 44 Z" fill={RED} />
      <Path d="M86 56 L150 56 Q158 56 156 48" stroke={GOLD} strokeWidth={3} fill="none" strokeLinecap="round" />
      <Path d="M96 52 L94 56 M140 52 L142 56" stroke={GOLD} strokeWidth={2.5} />
      <Rect x={118} y={14} width={14} height={16} rx={2} fill={GREEN} />
      <Rect x={124} y={14} width={3} height={16} fill={GOLD} />
      <Rect x={102} y={18} width={14} height={12} rx={2} fill={GOLD} />
      <Rect x={108} y={18} width={3} height={12} fill={RED} />
      <Path d="M88 34 L150 34" stroke={SNOW} strokeWidth={2} opacity={0.5} />
    </Svg>
  );
}
