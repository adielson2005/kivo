// SVGs do mascote oficial (mesmo desenho do app) para os posts.
import { writeFileSync } from 'node:fs';
const { mascotSvg } = await import('../../apps/mobile/src/components/mascot/mascotSvg.ts');
const set = [['wave', 'happy'], ['wave', 'joy'], ['thumbsUp', 'happy'], ['celebrate', 'joy'], ['point', 'wink'], ['laptop', 'focus'], ['think', 'curious'], ['cover', 'curious']];
for (const [pose, face] of set) writeFileSync(`marca/mascote-${pose}-${face}.svg`, mascotSvg({ pose, face }));
writeFileSync('marca/mascote-cabeca-happy.svg', mascotSvg({ headOnly: true, face: 'happy' }));
console.log('ok');
