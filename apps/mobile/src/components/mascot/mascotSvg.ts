/**
 * Mascote oficial da Kivo Lab — fonte única do desenho.
 *
 * Gera SVG puro (string) a partir de partes geométricas: o app renderiza com
 * <SvgXml> e o gerador da marca (brand/build.mjs) usa o mesmo arquivo para
 * exportar PNG/SVG. Não use imports aqui: o Node lê este arquivo direto
 * (type stripping), sem bundler.
 *
 * Linguagem visual: formas cheias e arredondadas, sem contorno pesado, só a
 * paleta da marca (marinho, azul, laranja, marfim). O "K" do moletom é o
 * símbolo K-caminho com o ponto laranja.
 */

export type MascotPose = 'thumbsUp' | 'celebrate' | 'think' | 'point' | 'laptop' | 'wave' | 'cover';
export type MascotFace = 'happy' | 'joy' | 'curious' | 'think' | 'wink' | 'focus';

export type MascotOptions = {
  pose?: MascotPose;
  face?: MascotFace;
  /** Só a cabeça (avatar, feedback, listas). */
  headOnly?: boolean;
};

export const MASCOT_VIEWBOX = { full: '0 0 200 240', head: '26 0 148 150' } as const;
export const MASCOT_RATIO = { full: 200 / 240, head: 148 / 150 } as const;

const C = {
  navy950: '#060C22',
  navy900: '#0B1533',
  navy800: '#13214A',
  navy700: '#1E3063',
  blue: '#2F6BFF',
  blueDeep: '#1D4BD1',
  orange: '#FF7A2F',
  ivory: '#F7F4EC',
  glow: '#D6E3FF',
};

export const defaultFace: Record<MascotPose, MascotFace> = {
  thumbsUp: 'happy',
  celebrate: 'joy',
  think: 'think',
  point: 'wink',
  laptop: 'focus',
  wave: 'happy',
  cover: 'curious',
};

type P = [number, number];

/** Símbolo K-caminho (caixa 100×100), igual ao logotipo. */
function kSymbol(cx: number, cy: number, scale: number): string {
  return `<g transform="translate(${cx} ${cy}) scale(${scale}) translate(-49.5 -50)">
    <g fill="none" stroke="${C.ivory}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round">
      <path d="M32 24V76"/><path d="M32 52L64 76"/><path d="M32 52L48.5 39"/>
    </g>
    <circle cx="65" cy="26" r="9" fill="${C.orange}"/>
  </g>`;
}

function quad(a: P, c: P, b: P, t: number): P {
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
}

function unit(from: P, to: P): P {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  return [dx / len, dy / len];
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Manga com punho azul e mão; opcionalmente polegar para cima ou dedo apontando. */
function arm(from: P, ctrl: P, to: P, extra: 'none' | 'thumb' | 'finger' = 'none'): string {
  const cuff = quad(from, ctrl, to, 0.8);
  const d = unit(ctrl, to);
  const hand: P = [to[0] + d[0] * 9, to[1] + d[1] * 9];
  const sleeve = `<path d="M${from[0]} ${from[1]} Q${ctrl[0]} ${ctrl[1]} ${to[0]} ${to[1]}" fill="none" stroke="${C.navy700}" stroke-width="22" stroke-linecap="round"/>`;
  const cuffPath = `<path d="M${r1(cuff[0])} ${r1(cuff[1])} L${to[0]} ${to[1]}" stroke="${C.blue}" stroke-width="22.5" stroke-linecap="round"/>`;
  let fingers = '';
  if (extra === 'thumb') {
    fingers = `<rect x="${r1(hand[0] - 3.5)}" y="${r1(hand[1] - 27)}" width="12" height="21" rx="6" fill="${C.navy900}" stroke="${C.blue}" stroke-width="2.5"/>`;
  } else if (extra === 'finger') {
    const angle = r1((Math.atan2(d[1], d[0]) * 180) / Math.PI);
    const f: P = [hand[0] + d[0] * 15, hand[1] + d[1] * 15];
    fingers = `<rect x="${r1(f[0] - 11)}" y="${r1(f[1] - 5.5)}" width="22" height="11" rx="5.5" fill="${C.navy900}" stroke="${C.blue}" stroke-width="2.5" transform="rotate(${angle} ${r1(f[0])} ${r1(f[1])})"/>`;
  }
  const handCircle = `<circle cx="${r1(hand[0])}" cy="${r1(hand[1])}" r="13.5" fill="${C.navy900}" stroke="${C.blue}" stroke-width="2.5"/>`;
  return extra === 'thumb' ? sleeve + cuffPath + fingers + handCircle : sleeve + cuffPath + handCircle + fingers;
}

/**
 * Braço com a palma aberta sobre o olho (pose "cover"): palma maior que a mão
 * comum, inclinada, com marcas de dedos — as duas palmas se encostam no meio,
 * para ler como "tampando os olhos" e não como um binóculo.
 */
function palmArm(side: 'left' | 'right'): string {
  const s = side === 'left' ? 1 : -1;
  const x = (v: number) => r1(100 - s * (100 - v));
  const from: P = side === 'left' ? [64, 148] : [136, 148];
  const ctrl: P = [x(36), 134];
  const to: P = [x(76), 110];
  const cuff = quad(from, ctrl, to, 0.8);
  const cx = x(86);
  const cy = 98;
  const tilt = -12 * s;
  const sleeve = `<path d="M${from[0]} ${from[1]} Q${ctrl[0]} ${ctrl[1]} ${to[0]} ${to[1]}" fill="none" stroke="${C.navy700}" stroke-width="22" stroke-linecap="round"/>`;
  const cuffPath = `<path d="M${r1(cuff[0])} ${r1(cuff[1])} L${to[0]} ${to[1]}" stroke="${C.blue}" stroke-width="22.5" stroke-linecap="round"/>`;
  const palm = `<ellipse cx="${cx}" cy="${cy}" rx="17.5" ry="15.5" fill="${C.navy900}" stroke="${C.blue}" stroke-width="2.5" transform="rotate(${tilt} ${cx} ${cy})"/>`;
  const fingers = [-7, 0, 7]
    .map((dx) => `<path d="M${r1(cx + dx)} ${cy - 13} L${r1(cx + dx * 1.1)} ${cy - 5}" stroke="${C.blue}" stroke-width="2" stroke-linecap="round" opacity="0.7" transform="rotate(${tilt} ${cx} ${cy})"/>`)
    .join('');
  return sleeve + cuffPath + palm + fingers;
}

function eyes(face: MascotFace): string {
  const glowArc = (d: string) =>
    `<path d="${d}" fill="none" stroke="${C.blue}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" opacity="0.45"/>` +
    `<path d="${d}" fill="none" stroke="${C.glow}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
  const oval = (cx: number, cy: number) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="11" ry="13" fill="${C.blue}" opacity="0.4"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="7.5" ry="9.5" fill="${C.glow}"/>` +
    `<circle cx="${cx + 2.5}" cy="${cy - 3.5}" r="2.6" fill="#FFFFFF"/>`;
  switch (face) {
    case 'happy':
      return glowArc('M72 100 Q82 86 92 100') + glowArc('M108 100 Q118 86 128 100');
    case 'joy':
      return glowArc('M74 88 L88 96 L74 104') + glowArc('M126 88 L112 96 L126 104');
    case 'curious':
      return oval(82, 96) + oval(118, 96);
    case 'think':
      return oval(86, 91) + oval(122, 91) + glowArc('M76 76 L92 73');
    case 'wink':
      return glowArc('M72 100 Q82 86 92 100') + oval(118, 96);
    case 'focus':
      return glowArc('M73 96 H91') + glowArc('M109 96 H127');
  }
}

/**
 * Formas da boca de quem fala (videoaulas), as mesmas que a API calcula do áudio
 * (services/api/src/kivo_api/lipsync.py): X fechada, C dentes quase juntos, A bem aberta,
 * E aberta e larga, O aberta e redonda, I estreita e larga, U pequena e redonda.
 */
export type MouthShape = 'X' | 'C' | 'A' | 'E' | 'O' | 'I' | 'U';
export const MOUTH_SHAPES: readonly MouthShape[] = ['X', 'C', 'A', 'E', 'O', 'I', 'U'];

/** Centro da boca no visor, abaixo dos olhos. */
const MOUTH = { x: 100, y: 121 };

function mouthShape(shape: MouthShape): string {
  const { x, y } = MOUTH;
  // Mesmo brilho dos olhos: halo azul por fora, linha clara, dentro escuro.
  const open = (rx: number, ry: number, tongue = false) =>
    `<ellipse cx="${x}" cy="${y + ry / 3}" rx="${rx + 2.5}" ry="${ry + 2.5}" fill="${C.blue}" opacity="0.4"/>` +
    `<ellipse cx="${x}" cy="${y + ry / 3}" rx="${rx}" ry="${ry}" fill="${C.navy900}" stroke="${C.glow}" stroke-width="2.6"/>` +
    (tongue ? `<ellipse cx="${x}" cy="${r1(y + ry / 3 + ry * 0.5)}" rx="${r1(rx * 0.55)}" ry="${r1(ry * 0.32)}" fill="${C.orange}" opacity="0.85"/>` : '');
  switch (shape) {
    case 'X':
      return (
        `<path d="M${x - 10} ${y - 2} Q${x} ${y + 5} ${x + 10} ${y - 2}" fill="none" stroke="${C.blue}" stroke-width="8" stroke-linecap="round" opacity="0.45"/>` +
        `<path d="M${x - 10} ${y - 2} Q${x} ${y + 5} ${x + 10} ${y - 2}" fill="none" stroke="${C.glow}" stroke-width="3.6" stroke-linecap="round"/>`
      );
    case 'C':
      return (
        `<rect x="${x - 12.5}" y="${y - 5.5}" width="25" height="11" rx="5.5" fill="${C.blue}" opacity="0.4"/>` +
        `<rect x="${x - 10.5}" y="${y - 3.5}" width="21" height="7" rx="3.5" fill="${C.glow}"/>` +
        `<path d="M${x - 8} ${y} H${x + 8}" stroke="${C.navy800}" stroke-width="1.4" stroke-linecap="round"/>`
      );
    case 'A':
      return open(9.5, 9, true);
    case 'E':
      return open(12, 5.5, true);
    case 'O':
      return open(7, 8.5);
    case 'I':
      return open(11, 3.2);
    case 'U':
      return open(4.8, 5.4);
  }
}

/** A boca sozinha, no mesmo viewBox do corpo inteiro (camada por cima da cabeça). */
export function mouthSvg(shape: MouthShape): string {
  return svg(MASCOT_VIEWBOX.full, mouthShape(shape));
}

/** Cabeça sem os olhos (os olhos são uma camada própria, para piscar). */
function headBase(): string {
  return `
  <g>
    <path d="M50 60 L40 12 Q39 4 47 7 L88 32 Z" fill="${C.blue}" stroke="${C.blue}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M150 60 L160 12 Q161 4 153 7 L112 32 Z" fill="${C.blueDeep}" stroke="${C.blueDeep}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M54 50 L49 22 L74 36 Z" fill="${C.orange}" stroke="${C.orange}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M146 50 L151 22 L126 36 Z" fill="${C.orange}" stroke="${C.orange}" stroke-width="4" stroke-linejoin="round"/>
    <ellipse cx="103" cy="88" rx="69" ry="61" fill="${C.blueDeep}"/>
    <ellipse cx="99" cy="84" rx="68" ry="60" fill="${C.blue}"/>
    <ellipse cx="100" cy="93" rx="55" ry="47" fill="${C.navy800}"/>
    <ellipse cx="100" cy="95" rx="49" ry="41" fill="${C.navy950}"/>
    <path d="M62 86 Q68 68 88 61" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.14"/>
    <circle cx="66" cy="113" r="5" fill="${C.orange}" opacity="0.85"/>
    <circle cx="134" cy="113" r="5" fill="${C.orange}" opacity="0.85"/>
  </g>`;
}

function head(face: MascotFace): string {
  return `<g>${headBase()}${eyes(face)}</g>`;
}

const shadow = `<ellipse cx="100" cy="232" rx="50" ry="5" fill="${C.navy900}" opacity="0.14"/>`;

function torso(): string {
  return `
  <g>
    <rect x="72" y="192" width="22" height="22" rx="8" fill="${C.navy800}"/>
    <rect x="106" y="192" width="22" height="22" rx="8" fill="${C.navy800}"/>
    <rect x="56" y="219" width="42" height="10" rx="5" fill="#FFFFFF" stroke="#CFC7B6" stroke-width="1.5"/>
    <path d="M62 220 Q60 207 76 205 H90 Q97 205 97 212 V220 Z" fill="${C.blue}"/>
    <path d="M73 213 H89" stroke="${C.orange}" stroke-width="3.5" stroke-linecap="round"/>
    <rect x="102" y="219" width="42" height="10" rx="5" fill="#FFFFFF" stroke="#CFC7B6" stroke-width="1.5"/>
    <path d="M138 220 Q140 207 124 205 H110 Q103 205 103 212 V220 Z" fill="${C.blueDeep}"/>
    <path d="M111 213 H127" stroke="${C.orange}" stroke-width="3.5" stroke-linecap="round"/>
    <rect x="52" y="126" width="96" height="76" rx="26" fill="${C.navy700}" stroke="${C.blue}" stroke-opacity="0.35" stroke-width="2"/>
    <rect x="126" y="146" width="12" height="42" rx="6" fill="${C.navy800}" opacity="0.7"/>
    <rect x="72" y="178" width="56" height="13" rx="6.5" fill="${C.navy800}"/>
    <rect x="54" y="192" width="92" height="9" rx="4.5" fill="${C.blue}"/>
    ${kSymbol(100, 166, 0.24)}
  </g>`;
}

const strings = `
  <path d="M87 144 L84 161" stroke="${C.orange}" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M113 144 L116 161" stroke="${C.orange}" stroke-width="3.5" stroke-linecap="round"/>
  <circle cx="84" cy="163" r="3.5" fill="${C.ivory}"/>
  <circle cx="116" cy="163" r="3.5" fill="${C.ivory}"/>`;

const sparks = `
  <g stroke="${C.orange}" stroke-width="4.5" stroke-linecap="round">
    <path d="M160 22 L167 10"/><path d="M169 33 L181 28"/><path d="M151 15 L152 3"/>
  </g>`;

const question = `
  <path d="M168 24 Q168 13 178 13 Q188 13 188 22 Q188 29 179 32 L179 38" fill="none" stroke="${C.blue}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="179" cy="47" r="3.4" fill="${C.blue}"/>`;

function laptop(): string {
  return `
  <rect x="56" y="158" width="88" height="52" rx="8" fill="${C.navy900}" stroke="${C.navy700}" stroke-width="3"/>
  ${kSymbol(100, 184, 0.3)}
  <rect x="48" y="206" width="104" height="9" rx="4.5" fill="${C.navy800}"/>`;
}

/** Ombros: pivôs dos braços (também usados nas animações). */
export const SHOULDER = { left: [64, 148] as P, right: [136, 148] as P };

type PoseParts = { back: string[]; front: string[]; props: string; extras: string };

function poseParts(pose: MascotPose): PoseParts {
  const L = SHOULDER.left;
  const R = SHOULDER.right;
  const downR = arm(R, [156, 170], [150, 186]);
  switch (pose) {
    case 'thumbsUp':
      return { back: [downR], front: [arm(L, [36, 150], [30, 114], 'thumb')], props: '', extras: '' };
    case 'celebrate':
      return { back: [], front: [arm(L, [36, 150], [30, 114]), arm(R, [164, 150], [170, 114])], props: '', extras: sparks };
    case 'think':
      return { back: [downR], front: [arm(L, [60, 178], [88, 156])], props: '', extras: question };
    case 'point':
      return { back: [arm(L, [42, 162], [58, 182])], front: [arm(R, [160, 152], [178, 136], 'finger')], props: '', extras: '' };
    case 'laptop':
      return { back: [], front: [arm(L, [50, 172], [66, 190]), arm(R, [150, 172], [134, 190])], props: laptop(), extras: '' };
    case 'wave':
      // Braço direito levantado (acena); o esquerdo descansa ao lado do corpo.
      return { back: [arm(L, [44, 170], [50, 186])], front: [arm(R, [162, 146], [168, 108])], props: '', extras: '' };
    case 'cover':
      // As duas mãos sobre os olhos ("não estou olhando") — usada no campo de senha.
      return { back: [], front: [palmArm('left'), palmArm('right')], props: '', extras: '' };
  }
}

const svg = (viewBox: string, content: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${content}</svg>`;

/** SVG completo do mascote. */
export function mascotSvg({ pose = 'thumbsUp', face, headOnly = false }: MascotOptions = {}): string {
  const f = face ?? defaultFace[pose];
  if (headOnly) return svg(MASCOT_VIEWBOX.head, head(f));
  const p = poseParts(pose);
  return svg(
    MASCOT_VIEWBOX.full,
    `${shadow}${p.back.join('')}${torso()}${strings}${head(f)}${p.props}${p.front.join('')}${p.extras}`,
  );
}

/**
 * O mesmo desenho em camadas (mesmo viewBox, empilhadas na mesma ordem),
 * para animar cada parte: sombra, braços, corpo, cabeça, olhos e efeitos.
 * Sobrepostas, as camadas reproduzem exatamente `mascotSvg`.
 */
export type MascotLayers = {
  shadow: string;
  back: string[];
  body: string;
  head: string;
  eyes: string;
  /** Acessórios na frente do corpo e atrás dos braços (notebook). */
  props: string;
  front: string[];
  extras: string;
};

export function mascotLayers({ pose = 'thumbsUp', face }: Omit<MascotOptions, 'headOnly'> = {}): MascotLayers {
  const f = face ?? defaultFace[pose];
  const p = poseParts(pose);
  const full = (content: string) => (content ? svg(MASCOT_VIEWBOX.full, content) : '');
  return {
    shadow: full(shadow),
    back: p.back.map(full),
    body: full(`${torso()}${strings}`),
    head: full(headBase()),
    eyes: full(eyes(f)),
    props: full(p.props),
    front: p.front.map(full),
    extras: full(p.extras),
  };
}

/**
 * Gorro de Natal estilo clássico (cone cheio, aba branca fofa abraçando a cabeça e
 * pompom), por cima da cabeça do mascote. As coordenadas estão no espaço do corpo
 * inteiro; com `headOnly` ele é emitido no viewBox da cabeça (avatar), encaixando
 * do mesmo jeito que `mascotSvg({ headOnly: true })`.
 */
export function santaHatSvg(headOnly = false): string {
  return svg(
    headOnly ? MASCOT_VIEWBOX.head : MASCOT_VIEWBOX.full,
    `<g stroke="#20315A" stroke-width="2.4" stroke-linejoin="round">
    <path d="M58 54 C 48 24 88 10 116 17 C 146 24 160 44 152 54 C 128 46 86 46 62 54 Z" fill="#E33B3B"/>
    <path d="M116 17 C 146 24 160 44 152 54 C 142 48 132 47 124 47 C 130 32 124 22 116 17 Z" fill="#B82A2A" stroke="none"/>
    <path d="M50 56 Q53 47 62 50 Q71 44 80 49 Q90 44 100 49 Q110 44 120 49 Q130 44 139 49 Q148 47 151 55 Q153 64 144 64 Q100 74 58 65 Q48 64 50 56 Z" fill="#FFFFFF"/>
    <circle cx="156" cy="46" r="8.5" fill="#FFFFFF"/>
  </g>`,
  );
}
