// Exporta o mascote oficial (apps/mobile/src/components/mascot/mascotSvg.ts) em camadas,
// para o vídeo animar braços, cabeça, olhos e a boca. Rode: node --experimental-strip-types mascote.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const { mascotLayers, mascotSvg, MASCOT_VIEWBOX } = await import('../../../apps/mobile/src/components/mascot/mascotSvg.ts');
const faces = ['happy', 'joy', 'curious', 'wink', 'focus', 'think'];
const poses = ['wave', 'point', 'thumbsUp', 'celebrate', 'laptop', 'think'];
const out = { viewBox: MASCOT_VIEWBOX.full, poses: {}, eyes: {}, head: mascotSvg({ headOnly: true, face: 'happy' }) };
for (const pose of poses) {
  const l = mascotLayers({ pose });
  out.poses[pose] = { shadow: l.shadow, back: l.back, body: l.body, head: l.head, props: l.props, front: l.front, extras: l.extras };
}
for (const face of faces) out.eyes[face] = mascotLayers({ pose: 'wave', face }).eyes;
writeFileSync(join(HERE, 'mascote.json'), JSON.stringify(out));
console.log('mascote.json:', Object.keys(out.poses).join(', '));
