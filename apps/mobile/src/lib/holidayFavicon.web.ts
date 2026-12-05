/**
 * Ícone do site (favicon da aba do navegador) com gorro de Natal, só na temporada.
 *
 * Troca o ícone em tempo de execução, sem mexer no arquivo `favicon.png` do build:
 * por isso ele volta ao normal sozinho em 02/01/2027, sem precisar republicar o site.
 * A geometria do gorro é a mesma do logo e do ícone nativo (SantaHatPaths / brand/build.mjs).
 */
import { isHolidaySeason } from './season';

// Bloco do app (marinho, cantos arredondados) + símbolo K + gorro, no viewBox 100×100.
const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
<rect width="100" height="100" rx="22" fill="#0B1533"/>
<g transform="translate(50 50) scale(0.92) translate(-49.5 -50)">
<g fill="none" stroke="#F7F4EC" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><path d="M32 24V76"/><path d="M32 52L64 76"/><path d="M32 52L48.5 39"/></g>
<circle cx="65" cy="26" r="9" fill="#FF7A2F"/>
<path d="M19.1 25 Q12.5 0 36.5 0 Q54.9 2.2 54.9 19.6 Q40.8 13 31 15.2 Q23.4 17.4 23.4 25 Z" fill="#D62839"/>
<path d="M36.5 0 Q54.9 2.2 54.9 19.6 Q45.2 13 37.5 13 Q38.6 4.3 36.5 0 Z" fill="#9E1B2B" opacity="0.5"/>
<path d="M12.5 25 Q33.2 15.2 57.1 25 L54.9 33.7 Q33.2 22.8 14.7 33.7 Z" fill="#FFFFFF" stroke="#E4E9F2" stroke-width="2.17" stroke-linejoin="round"/>
<circle cx="11.5" cy="4.3" r="6" fill="#FFFFFF" stroke="#E4E9F2" stroke-width="2.17"/>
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
