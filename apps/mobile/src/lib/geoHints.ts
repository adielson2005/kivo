/**
 * Pistas de onde a pessoa está, enviadas no cadastro para decidir se o CPF é obrigatório
 * (a API cruza com o país do IP — services/api/src/kivo_api/geo.py). São só o fuso horário e o
 * idioma do aparelho; nada identifica a pessoa. Tudo entre try/catch: numa plataforma sem
 * `Intl` completo, volta `undefined` e a API decide só pelo IP.
 */
export type GeoHints = { timezone?: string; locale?: string };

export function geoHints(): GeoHints {
  const hints: GeoHints = {};
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions();
    if (resolved.timeZone) hints.timezone = resolved.timeZone;
    if (resolved.locale) hints.locale = resolved.locale;
  } catch {
    // Sem Intl utilizável: segue sem as pistas.
  }
  // Na web, o idioma do navegador é a melhor fonte.
  try {
    const nav = typeof navigator !== 'undefined' ? navigator.language : undefined;
    if (nav) hints.locale = nav;
  } catch {
    // navigator ausente (nativo): mantém o do Intl.
  }
  return hints;
}
