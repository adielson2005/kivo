// Gera todas as versões do logotipo Kivo Lab (SVG) e os ícones/splash do app (PNG).
// Fonte única da geometria da marca. Rode com: pnpm brand:build
//
// A geometria é replicada em apps/mobile/src/components/brand/geometry.ts —
// altere os dois lugares juntos.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const out = join(here, 'logo');
const appImages = join(root, 'apps/mobile/assets/images');
const fontDir = join(root, 'apps/mobile/node_modules/@expo-google-fonts');
const fontFiles = [
  join(fontDir, 'manrope/600SemiBold/Manrope_600SemiBold.ttf'),
  join(fontDir, 'manrope/800ExtraBold/Manrope_800ExtraBold.ttf'),
  join(fontDir, 'jetbrains-mono/500Medium/JetBrainsMono_500Medium.ttf'),
];

mkdirSync(out, { recursive: true });

// ── Cores da marca ───────────────────────────────────────────────
const NAVY = '#0B1533';
const NAVY_700 = '#1E3063';
const IVORY = '#F7F4EC';
const ORANGE = '#FF7A2F';
const BLUE = '#2F6BFF';
const TEAL = '#19B39E';
const GRAPHITE = '#1A1F2C';

// ── Símbolo "K-caminho" (caixa 100×100) ──────────────────────────
// Haste = base sólida (fundamentos). Perna inferior = o caminho já feito.
// Braço superior interrompido + ponto laranja = o próximo passo.
const SYMBOL_BOX = { x: 25, y: 17, w: 49, h: 66 }; // bounding box visual
const symbol = (ink, dot) => `
  <g fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round">
    <path d="M32 24V76"/>
    <path d="M32 52L64 76"/>
    <path d="M32 52L48.5 39"/>
  </g>
  <circle cx="65" cy="26" r="9" fill="${dot}"/>`;

// Especial de Natal: gorro no ícone do app, só quando BRAND_HOLIDAY=1 (reverter em
// janeiro é rodar `pnpm brand:build` sem a variável). Geometria no mesmo espaço do
// símbolo (coords do K), igual ao logo no app (components/brand/Logo.tsx → SantaHatPaths).
const HOLIDAY = process.env.BRAND_HOLIDAY === '1';
const santaHat = `
  <path d="M19.1 25 Q12.5 0 36.5 0 Q54.9 2.2 54.9 19.6 Q40.8 13 31 15.2 Q23.4 17.4 23.4 25 Z" fill="#D62839"/>
  <path d="M36.5 0 Q54.9 2.2 54.9 19.6 Q45.2 13 37.5 13 Q38.6 4.3 36.5 0 Z" fill="#9E1B2B" opacity="0.5"/>
  <path d="M12.5 25 Q33.2 15.2 57.1 25 L54.9 33.7 Q33.2 22.8 14.7 33.7 Z" fill="#FFFFFF" stroke="#E4E9F2" stroke-width="2.17" stroke-linejoin="round"/>
  <circle cx="11.5" cy="4.3" r="6" fill="#FFFFFF" stroke="#E4E9F2" stroke-width="2.17"/>`;
const hatIf = HOLIDAY ? santaHat : '';

// ── Wordmark "kivo lab" (caixa 333×72) ───────────────────────────
// Monolinear, cantos redondos, mesma grade (altura-x 24–72, ascendente 0).
// O pingo do "i" é o ponto laranja da marca. "lab" começa em x=203.
const WORD = { w: 333, h: 72 };
const wordmark = (ink, dot) => `
  <g fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round">
    <path d="M7 7V65"/>
    <path d="M33 31L7 48L34 65"/>
    <path d="M57 31V65"/>
    <path d="M79 31L96 65L113 31"/>
    <circle cx="153" cy="48" r="17"/>
    <g transform="translate(203 0)">
      <path d="M7 7V65"/>
      <circle cx="48" cy="48" r="17"/>
      <path d="M65 31V65"/>
      <path d="M89 7V65"/>
      <circle cx="106" cy="48" r="17"/>
    </g>
  </g>
  <circle cx="57" cy="10" r="8.5" fill="${dot}"/>`;

// Bloco (tile) do app: quadrado arredondado com o símbolo.
const tile = (bg, ink, dot, size = 100, radius = 24) => `
  <rect width="${size}" height="${size}" rx="${radius}" fill="${bg}"/>
  <g transform="translate(${size / 2} ${size / 2}) scale(${(size / 100) * 0.92}) translate(-49.5 -50)">${symbol(ink, dot)}</g>`;

const svg = (w, h, body, bg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${
    bg ? `<rect width="${w}" height="${h}" fill="${bg}"/>` : ''
  }${body}\n</svg>\n`;

const write = (name, content) => writeFileSync(join(out, name), content);

const png = (content, file, width) => {
  const r = new Resvg(content, {
    fitTo: { mode: 'width', value: width },
    font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'Manrope' },
  });
  writeFileSync(file, r.render().asPng());
};

const variants = {
  light: { ink: NAVY, dot: ORANGE, tileBg: NAVY, tileInk: IVORY },
  dark: { ink: IVORY, dot: ORANGE, tileBg: NAVY_700, tileInk: IVORY },
  mono: { ink: 'currentColor', dot: 'currentColor', tileBg: 'currentColor', tileInk: '#FFFFFF', tileDot: '#FFFFFF' },
};

// ── 1. Símbolo (versão reduzida) ─────────────────────────────────
const symbolSvg = (v) =>
  svg(SYMBOL_BOX.w + 16, SYMBOL_BOX.h + 16,
    `<g transform="translate(${8 - SYMBOL_BOX.x} ${8 - SYMBOL_BOX.y})">${symbol(v.ink, v.dot)}</g>`);

// ── 2. Wordmark ──────────────────────────────────────────────────
const wordmarkSvg = (v) => svg(WORD.w, WORD.h, wordmark(v.ink, v.dot));

// ── 3. Horizontal: tile + wordmark ───────────────────────────────
const horizontalSvg = (v) =>
  svg(72 + 24 + WORD.w, 72,
    `<g>${tile(v.tileBg, v.tileInk, v.tileDot ?? v.dot, 72, 18)}</g><g transform="translate(96 0)">${wordmark(v.ink, v.dot)}</g>`);

// ── 4. Principal (empilhado) com slogan ──────────────────────────
const primarySvg = (v, sloganColor) =>
  svg(380, 260,
    `<g transform="translate(150 0)">${tile(v.tileBg, v.tileInk, v.tileDot ?? v.dot, 80, 20)}</g>
     <g transform="translate(23.5 112)">${wordmark(v.ink, v.dot)}</g>
     <text x="190" y="240" text-anchor="middle" font-family="Manrope" font-weight="600" font-size="17" fill="${sloganColor}">Tecnologia se aprende fazendo.</text>`);

for (const [name, v] of Object.entries(variants)) {
  const suffix = name === 'light' ? '' : `-${name}`;
  write(`kivo-lab-symbol${suffix}.svg`, symbolSvg(v));
  write(`kivo-lab-wordmark${suffix}.svg`, wordmarkSvg(v));
  write(`kivo-lab-horizontal${suffix}.svg`, horizontalSvg(v));
}
write('kivo-lab-primary.svg', primarySvg(variants.light, '#4A5266'));
write('kivo-lab-primary-dark.svg', primarySvg(variants.dark, '#C9CEDC'));

// ── 5. Ícone do app ──────────────────────────────────────────────
// Na temporada (BRAND_HOLIDAY=1), o gorro entra por cima do símbolo, na mesma transform.
const iconSvg = svg(1024, 1024,
  `<g transform="translate(512 512) scale(8.6) translate(-49.5 -50)">${symbol(IVORY, ORANGE)}${hatIf}</g>`, NAVY);
write('kivo-lab-app-icon.svg', iconSvg);
png(iconSvg, join(appImages, 'icon.png'), 1024);

// Android adaptive icon (o sistema aplica a máscara; manter na zona segura de 66%).
// Com o gorro, o conjunto é um pouco menor e recentralizado para o pompom não ser cortado.
const adaptiveTransform = HOLIDAY
  ? 'translate(275 284) scale(2.8) translate(-49.5 -50)'
  : 'translate(256 256) scale(3.1) translate(-49.5 -50)';
const adaptiveFg = svg(512, 512, `<g transform="${adaptiveTransform}">${symbol(IVORY, ORANGE)}${hatIf}</g>`);
png(adaptiveFg, join(appImages, 'android-icon-foreground.png'), 512);
png(svg(512, 512, '', NAVY), join(appImages, 'android-icon-background.png'), 512);
const adaptiveMono = svg(432, 432,
  `<g transform="translate(216 216) scale(2.6) translate(-49.5 -50)">${symbol('#FFFFFF', '#FFFFFF')}</g>`);
png(adaptiveMono, join(appImages, 'android-icon-monochrome.png'), 432);

// Splash nativo SEM o ponto: a abertura animada do app faz o ponto percorrer o K.
const splash = svg(SYMBOL_BOX.w + 16, SYMBOL_BOX.h + 16,
  `<g transform="translate(${8 - SYMBOL_BOX.x} ${8 - SYMBOL_BOX.y})">${symbol(IVORY, 'none')}</g>`);
png(splash, join(appImages, 'splash-icon.png'), 260);

// Favicon (tile com cantos arredondados)
png(svg(100, 100, tile(NAVY, IVORY, ORANGE, 100, 22)), join(appImages, 'favicon.png'), 48);

// ── 6. Folha da marca (apresentação) ─────────────────────────────
const swatch = (x, y, color, name, hex, role, textColor = GRAPHITE) => `
  <g transform="translate(${x} ${y})">
    <rect width="168" height="96" rx="14" fill="${color}" stroke="#00000014"/>
    <text x="0" y="122" font-family="Manrope" font-weight="800" font-size="15" fill="${textColor}">${name}</text>
    <text x="0" y="142" font-family="JetBrains Mono" font-weight="500" font-size="12" fill="#5A6273">${hex}</text>
    <text x="0" y="160" font-family="Manrope" font-weight="600" font-size="12" fill="#5A6273">${role}</text>
  </g>`;
const label = (x, y, t, color = '#5A6273') =>
  `<text x="${x}" y="${y}" font-family="JetBrains Mono" font-weight="500" font-size="12" letter-spacing="1.6" fill="${color}">${t}</text>`;

const sheet = svg(1600, 1180, `
  <rect width="1600" height="1180" fill="${IVORY}"/>
  ${label(64, 72, 'KIVO LAB · IDENTIDADE VISUAL · v2')}
  <text x="64" y="120" font-family="Manrope" font-weight="800" font-size="40" fill="${GRAPHITE}" letter-spacing="-1">O caminho até o próximo ponto.</text>
  <text x="64" y="154" font-family="Manrope" font-weight="600" font-size="17" fill="#4A5266">A haste é a base. A perna é o caminho já percorrido. O braço aponta para o ponto laranja: o próximo passo de quem aprende.</text>

  ${label(64, 222, '01 — PRINCIPAL')}
  <rect x="64" y="240" width="460" height="330" rx="24" fill="#FFFFFF" stroke="#E3DDD0"/>
  <g transform="translate(104 274)">${primarySvg(variants.light, '#4A5266').replace(/<\/?svg[^>]*>/g, '')}</g>
  <rect x="548" y="240" width="460" height="330" rx="24" fill="${NAVY}"/>
  <g transform="translate(588 274)">${primarySvg(variants.dark, '#C9CEDC').replace(/<\/?svg[^>]*>/g, '')}</g>

  ${label(1032, 222, '02 — ÍCONE DO APP')}
  <g transform="translate(1032 240)">
    <g transform="scale(0.2)"><rect width="1024" height="1024" rx="230" fill="${NAVY}"/><g transform="translate(512 512) scale(8.6) translate(-49.5 -50)">${symbol(IVORY, ORANGE)}</g></g>
    <g transform="translate(236 0) scale(0.1)"><rect width="1024" height="1024" rx="230" fill="${NAVY}"/><g transform="translate(512 512) scale(8.6) translate(-49.5 -50)">${symbol(IVORY, ORANGE)}</g></g>
    <g transform="translate(360 0) scale(0.047)"><rect width="1024" height="1024" rx="230" fill="${NAVY}"/><g transform="translate(512 512) scale(8.6) translate(-49.5 -50)">${symbol(IVORY, ORANGE)}</g></g>
    <g transform="translate(236 128) scale(0.1)"><circle cx="512" cy="512" r="512" fill="${NAVY}"/><g transform="translate(512 512) scale(7.2) translate(-49.5 -50)">${symbol(IVORY, ORANGE)}</g></g>
    <text x="0" y="266" font-family="Manrope" font-weight="600" font-size="13" fill="#4A5266">Legível de 1024 px a 48 px. Máscara redonda no Android.</text>
  </g>

  ${label(64, 628, '03 — HORIZONTAL · REDUZIDA · MONOCROMÁTICA')}
  <rect x="64" y="646" width="944" height="150" rx="24" fill="#FFFFFF" stroke="#E3DDD0"/>
  <g transform="translate(96 695) scale(0.72)">${horizontalSvg(variants.light).replace(/<\/?svg[^>]*>/g, '')}</g>
  <g transform="translate(432 680)">${symbolSvg(variants.light).replace(/<\/?svg[^>]*>/g, '')}</g>
  <g transform="translate(540 695) scale(0.72)" color="${GRAPHITE}">${horizontalSvg(variants.mono).replace(/<\/?svg[^>]*>/g, '').replace('fill="#FFFFFF"', `fill="#FFFFFF"`)}</g>
  <g transform="translate(876 680)" color="${GRAPHITE}">${symbolSvg(variants.mono).replace(/<\/?svg[^>]*>/g, '')}</g>

  <rect x="1032" y="646" width="504" height="150" rx="24" fill="${NAVY}"/>
  <g transform="translate(1064 695) scale(0.72)">${horizontalSvg(variants.dark).replace(/<\/?svg[^>]*>/g, '')}</g>
  <g transform="translate(1430 680)">${symbolSvg(variants.dark).replace(/<\/?svg[^>]*>/g, '')}</g>

  ${label(64, 858, '04 — CORES')}
  ${swatch(64, 876, NAVY, 'Marinho', '#0B1533', 'Identidade e navegação')}
  ${swatch(256, 876, BLUE, 'Azul vivo', '#2F6BFF', 'Interação e tecnologia')}
  ${swatch(448, 876, ORANGE, 'Laranja', '#FF7A2F', 'Ações e o ponto da marca')}
  ${swatch(640, 876, TEAL, 'Verde-azulado', '#19B39E', 'Progresso e acerto')}
  ${swatch(832, 876, IVORY, 'Marfim', '#F7F4EC', 'Superfícies claras')}
  ${swatch(1024, 876, '#FFFFFF', 'Branco', '#FFFFFF', 'Leitura')}
  ${swatch(1216, 876, GRAPHITE, 'Grafite', '#1A1F2C', 'Textos')}

  ${label(1408, 858, '05 — TIPOGRAFIA')}
  <text x="1408" y="912" font-family="Manrope" font-weight="800" font-size="34" fill="${GRAPHITE}" letter-spacing="-0.8">Manrope</text>
  <text x="1408" y="942" font-family="Manrope" font-weight="600" font-size="14" fill="#4A5266">Títulos, interface e texto</text>
  <text x="1408" y="992" font-family="JetBrains Mono" font-weight="500" font-size="22" fill="${GRAPHITE}">mono()</text>
  <text x="1408" y="1018" font-family="Manrope" font-weight="600" font-size="14" fill="#4A5266">Código e rótulos técnicos</text>
`);
write('kivo-lab-brand-sheet.svg', sheet);
png(sheet, join(here, 'kivo-lab-brand-sheet.png'), 1600);

console.log('Marca Kivo Lab gerada em', out);

// ── 7. Mascote oficial ───────────────────────────────────────────
// Mesmo desenho usado no app (fonte única em TypeScript, lida pelo Node).
const { mascotSvg, MASCOT_VIEWBOX } = await import(
  new URL('../apps/mobile/src/components/mascot/mascotSvg.ts', import.meta.url).href
);
const mascotDir = join(here, 'mascot');
mkdirSync(mascotDir, { recursive: true });
const poses = [
  ['thumbsUp', 'Boas-vindas'],
  ['celebrate', 'Comemoração'],
  ['think', 'Pensando'],
  ['point', 'Dica'],
  ['laptop', 'Estudando'],
];
const faces = [
  ['happy', 'Feliz'],
  ['joy', 'Animado'],
  ['curious', 'Curioso'],
  ['think', 'Pensativo'],
  ['wink', 'Piscadinha'],
  ['focus', 'Focado'],
];
for (const [pose] of poses) writeFileSync(join(mascotDir, `kivo-lab-mascote-${pose}.svg`), mascotSvg({ pose }));
for (const [face] of faces) writeFileSync(join(mascotDir, `kivo-lab-mascote-cabeca-${face}.svg`), mascotSvg({ headOnly: true, face }));

const innerSvg = (s) => s.replace(/<svg[^>]*>/, '').replace('</svg>', '');
const caption = (x, y, t, color = '#4A5266', anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Manrope" font-weight="700" font-size="15" fill="${color}">${t}</text>`;
const bullet = (y, t) =>
  `<circle cx="1072" cy="${y - 5}" r="4" fill="${ORANGE}"/><text x="1086" y="${y}" font-family="Manrope" font-weight="600" font-size="16" fill="${GRAPHITE}">${t}</text>`;

const mascotSheet = svg(1600, 1080, `
  <rect width="1600" height="1080" fill="${IVORY}"/>
  ${label(64, 72, 'KIVO LAB · MASCOTE OFICIAL · v1')}
  <text x="64" y="120" font-family="Manrope" font-weight="800" font-size="40" fill="${GRAPHITE}" letter-spacing="-1">Curioso, prático e sempre do seu lado.</text>
  <text x="64" y="154" font-family="Manrope" font-weight="600" font-size="17" fill="#4A5266">Ele orienta, reage aos acertos e erros e comemora o progresso. O moletom leva o símbolo K-caminho com o ponto laranja.</text>

  <rect x="64" y="196" width="460" height="520" rx="28" fill="${NAVY}"/>
  <g transform="translate(114 236) scale(1.8)">${innerSvg(mascotSvg({ pose: 'thumbsUp' }))}</g>
  ${caption(294, 690, 'Pose principal', '#C9CEDC')}

  ${label(564, 214, '01 — POSES')}
  ${poses
    .map(([pose, name], i) => {
      const x = 564 + (i % 3) * 160;
      const y = 236 + Math.floor(i / 3) * 250;
      return `<rect x="${x}" y="${y}" width="148" height="232" rx="20" fill="#FFFFFF" stroke="#E3DDD0"/>
        <g transform="translate(${x + 6} ${y + 10}) scale(0.68)">${innerSvg(mascotSvg({ pose }))}</g>
        ${caption(x + 74, y + 214, name)}`;
    })
    .join('')}

  ${label(1064, 214, '02 — COMO USAR')}
  ${bullet(252, 'Para orientar, reagir e comemorar — nunca como enfeite.')}
  ${bullet(284, 'Cabeça a partir de 28 px; corpo a partir de 96 px.')}
  ${bullet(316, 'Só as cores da marca. Não distorcer nem recolorir.')}
  ${bullet(348, 'O "K" do moletom é sempre o símbolo oficial.')}
  ${bullet(380, 'Erro nunca é bronca: no erro, ele pensa junto.')}
  ${bullet(412, 'Expressão + texto + ícone: nunca só a cor.')}

  ${label(64, 772, '03 — EXPRESSÕES (AVATAR)')}
  ${faces
    .map(([face, name], i) => {
      const x = 64 + i * 250;
      return `<rect x="${x}" y="790" width="226" height="230" rx="20" fill="#FFFFFF" stroke="#E3DDD0"/>
        <g transform="translate(${x + 113 - 74 * 1.1} 812) scale(1.1) translate(-26 0)">${innerSvg(mascotSvg({ headOnly: true, face }))}</g>
        ${caption(x + 113, 1000, name)}`;
    })
    .join('')}
`);
writeFileSync(join(mascotDir, 'kivo-lab-mascote-folha.svg'), mascotSheet);
png(mascotSheet, join(here, 'kivo-lab-mascote.png'), 1600);
console.log('Mascote gerado em', mascotDir);

// ── 8. Foto de perfil (redes sociais) ────────────────────────────
// 1080×1080, quadrado cheio. Instagram, TikTok, LinkedIn e afins recortam em
// círculo: o desenho fica no miolo (até ~60% do raio) para sobrar respiro.
const socialDir = join(here, 'social');
mkdirSync(socialDir, { recursive: true });
const S = 1080;
const avatar = (body, bg) => svg(S, S, `<g transform="translate(${S / 2} ${S / 2})">${body}</g>`, bg);
const avatarSymbol = (ink, dot) => `<g transform="scale(8.6) translate(-49.5 -50)">${symbol(ink, dot)}</g>`;
const avatars = [
  ['kivo-lab-perfil', avatar(avatarSymbol(IVORY, ORANGE), NAVY)],
  ['kivo-lab-perfil-claro', avatar(avatarSymbol(NAVY, ORANGE), IVORY)],
  [
    'kivo-lab-perfil-mascote',
    avatar(`<g transform="scale(3.9) translate(-100 -76)">${innerSvg(mascotSvg({ headOnly: true, face: 'happy' }))}</g>`, IVORY),
  ],
];
for (const [name, content] of avatars) {
  writeFileSync(join(socialDir, `${name}.svg`), content);
  png(content, join(socialDir, `${name}.png`), S);
}
console.log('Fotos de perfil geradas em', socialDir);
