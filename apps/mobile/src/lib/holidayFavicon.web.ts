/**
 * Ícone do site (favicon da aba do navegador) com gorro de Natal, só na temporada.
 *
 * Troca o ícone em tempo de execução, sem mexer no arquivo `favicon.png` do build:
 * por isso ele volta ao normal sozinho em 02/01/2027, sem precisar republicar o site.
 * A geometria do gorro é a mesma do logo e do ícone nativo (SantaHatPaths / brand/build.mjs).
 */
import { isHolidaySeason } from './season';

// Bloco do app (marinho, cantos arredondados) + símbolo K + gorro (estilo Mercado
// Livre, mesmo do logo/ícone), no viewBox 100×100. O gorro é irmão do símbolo.
const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
<rect width="100" height="100" rx="22" fill="#0B1533"/>
<g transform="translate(50 50) scale(0.92) translate(-49.5 -50)">
<g fill="none" stroke="#F7F4EC" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><path d="M32 24V76"/><path d="M32 52L64 76"/><path d="M32 52L48.5 39"/></g>
<circle cx="65" cy="26" r="9" fill="#FF7A2F"/>
</g>
<g stroke="#20315A" stroke-width="1.3" stroke-linejoin="round">
<path d="M14 30 C 7 13 26 2 45 6 C 61 9 66 20 60 27 C 49 21 30 22 18 29 Z" fill="#E33B3B"/>
<path d="M45 6 C 61 9 66 20 60 27 C 54 23 48 22 43 22 C 46 14 47 9 45 6 Z" fill="#B82A2A" stroke="none"/>
<path d="M11 33 Q8 27 14 25 Q17 21 21 24 Q25 21 29 24 Q33 21 37 24 Q41 21 45 24 Q49 22 52 26 Q56 24 58 29 Q59 34 53 35 Q33 40 18 39 Q12 39 11 33 Z" fill="#FFFFFF"/>
<circle cx="13" cy="39" r="6.5" fill="#FFFFFF"/>
</g></svg>`;

/** Põe o gorro no favicon do navegador, só dentro da temporada. Seguro chamar sempre. */
export function applyHolidayFavicon(): void {
  if (typeof document === 'undefined' || !isHolidaySeason()) return;
  try {
    const href = `data:image/svg+xml,${encodeURIComponent(FAVICON_SVG)}`;
    let link = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.type = 'image/svg+xml';
    link.href = href;
  } catch {
    // Sem favicon não é problema: o site segue funcionando.
  }
}
