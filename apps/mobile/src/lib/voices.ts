/**
 * Vozes da leitura em voz alta: uma voz fixa por idioma, escolhida entre as do aparelho.
 *
 * O app não grava áudio: usa o leitor do próprio aparelho/navegador (sem rede e sem custo).
 * Cada aparelho tem vozes diferentes, então a escolha é feita por regras, sempre com o
 * mesmo resultado: a melhor voz natural do idioma, de preferência uma da lista abaixo, e
 * nunca vozes de efeito (robô, sussurro, sinos…). Depois de escolhida, é sempre ela.
 *
 * Funções puras (sem expo-speech): testadas em lib/__tests__/voices.test.ts.
 */

export type SpeechLang = 'pt-BR' | 'en-US' | 'es-ES' | 'fr-FR' | 'zh-CN';

/** O que o app precisa de cada voz (é o formato de `Speech.Voice`). */
export type VoiceInfo = { identifier: string; name: string; language: string; quality?: string };

type Profile = {
  /** Velocidade base: um pouco mais lenta em idiomas estrangeiros, para dar tempo de entender. */
  rate: number;
  pitch: number;
  /**
   * Vozes preferidas, da melhor para a pior, pelo nome (iOS, macOS, Windows/Edge, Chrome e
   * Android). Garante o mesmo "jeito" de voz em aparelhos diferentes, quando existe.
   */
  preferred: string[];
};

export const VOICE_PROFILES: Record<SpeechLang, Profile> = {
  'pt-BR': {
    rate: 1,
    pitch: 1,
    // Vozes masculinas primeiro: a voz do app é a de um menino (a do servidor); só sem ela vem a do aparelho.
    preferred: ['antonio', 'felipe', 'daniel', 'luciana', 'francisca', 'thalita', 'google português do brasil', 'pt-br-x-afs', 'pt-br-language'],
  },
  'en-US': {
    rate: 0.9,
    pitch: 1,
    preferred: ['samantha', 'ava', 'jenny', 'aria', 'google us english', 'en-us-x-sfg', 'en-us-x-tpf', 'en-us-language'],
  },
  'es-ES': {
    rate: 0.9,
    pitch: 1,
    preferred: ['mónica', 'monica', 'elvira', 'google español', 'es-es-x-eea', 'es-es-x-eee', 'es-es-language'],
  },
  'fr-FR': {
    rate: 0.9,
    pitch: 1,
    preferred: ['amélie', 'amelie', 'denise', 'google français', 'fr-fr-x-fra', 'fr-fr-x-frc', 'fr-fr-language'],
  },
  'zh-CN': {
    rate: 0.85,
    pitch: 1,
    preferred: ['tingting', 'ting-ting', 'xiaoxiao', 'google 普通话', 'cmn-cn-x-ccc', 'zh-cn-language'],
  },
};

/** Vozes de efeito ou de baixa qualidade que só atrapalham quem estuda. */
const NOVELTY =
  /eloquence|com\.apple\.speech\.synthesis|\b(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|deranged|hysterical|pipe organ|junior|ralph|fred|kathy|princess|bruce|agnes|vicki|victoria)\b/;

const normLang = (l: string) => l.replace(/_/g, '-').toLowerCase();

/** Mesma língua? `cmn` (Android) é o mandarim, como `zh`. */
function sameLanguage(voiceLang: string, lang: SpeechLang): boolean {
  const base = (l: string) => {
    const b = l.split('-')[0];
    return b === 'cmn' ? 'zh' : b;
  };
  return base(normLang(voiceLang)) === base(normLang(lang));
}

/** Pontos de uma voz para um idioma (null: não serve). */
export function scoreVoice(voice: VoiceInfo, lang: SpeechLang): number | null {
  if (!sameLanguage(voice.language, lang)) return null;
  const id = `${voice.name} ${voice.identifier}`.toLowerCase();
  if (NOVELTY.test(id)) return null;

  let score = 0;
  // Mesma variante (português do Brasil, não de Portugal; mandarim da China continental).
  const region = normLang(lang).split('-')[1];
  if (normLang(voice.language).split('-')[1] === region) score += 30;
  // Vozes naturais / melhoradas.
  if (voice.quality === 'Enhanced' || /premium|enhanced|natural|neural/.test(id)) score += 40;
  if (/premium/.test(id)) score += 10;
  if (/google/.test(id)) score += 15;
  // Android: vozes "network" dependem da internet e travam sem conexão.
  if (/network/.test(id)) score -= 20;
  if (/-local\b/.test(id)) score += 5;

  const preferred = VOICE_PROFILES[lang].preferred;
  const rank = preferred.findIndex((p) => id.includes(p));
  if (rank >= 0) score += 25 - rank;
  return score;
}

/** A voz deste idioma neste aparelho (identificador), ou null para deixar o padrão do sistema. */
export function pickVoice(voices: VoiceInfo[], lang: SpeechLang): string | null {
  let best: { voice: VoiceInfo; score: number } | null = null;
  for (const voice of voices) {
    const score = scoreVoice(voice, lang);
    if (score === null) continue;
    // Empate: ordem alfabética, para a escolha nunca mudar entre uma fala e outra.
    if (!best || score > best.score || (score === best.score && voice.identifier < best.voice.identifier)) {
      best = { voice, score };
    }
  }
  return best?.voice.identifier ?? null;
}

const PT_ABBREVIATIONS: [RegExp, string][] = [
  [/\bex\.:?/gi, 'por exemplo,'],
  [/\betc\./gi, 'etcétera.'],
  [/\bvs\./gi, 'versus'],
  [/\bobs\.:?/gi, 'observação:'],
  [/\bmin\b/g, 'minutos'],
];

/**
 * Símbolos de código lidos como uma professora leria (`x * 2` é "x vezes 2", `>=` é "maior ou
 * igual"): sem isso, a voz pula o símbolo e a frase perde o sentido ("x 2", "SELECT FROM").
 */
const PT_CODE_WORDS: [RegExp, string][] = [
  [/\bSELECT\s+\*/g, 'SELECT asterisco'],
  [/(\w)_(?=\w)/g, '$1 '], // nome_completo → "nome completo"
  [/\s*>=\s*/g, ' maior ou igual '],
  [/\s*<=\s*/g, ' menor ou igual '],
  [/\s*==\s*/g, ' igual igual '],
  [/\s*!=\s*/g, ' diferente '],
  [/\s+>\s+/g, ' maior que '],
  [/\s+<\s+/g, ' menor que '],
  [/\s+\+\s+/g, ' mais '],
  [/\s+-\s+(?=[\w(])/g, ' menos '],
  [/\s+\*\s+/g, ' vezes '],
  [/\s+\/\s+/g, ' dividido por '],
  [/\s+%\s+/g, ' resto da divisão por '],
  [/(\d)\s*%/g, '$1 por cento'],
  [/\s+=\s+/g, ' igual '],
  [/(?<=[A-Za-z])\/(?=[A-Za-z])/g, ' e '], // if/else → "if e else"
  [/@/g, ' arroba '],
];

/**
 * O texto do jeito que soa bem em voz alta: sem emojis nem símbolos de formatação, setas e
 * marcadores viram pausas, parênteses viram pausas curtas, abreviações e símbolos de código
 * viram palavras.
 */
export function speakable(text: string, lang: SpeechLang = 'pt-BR'): string {
  let t = text
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, '')
    .replace(/\s*(→|->|=>|⇒|•|·|—|–)\s*/g, ', ');
  if (lang === 'pt-BR') for (const [re, word] of PT_CODE_WORDS) t = t.replace(re, word);
  t = t
    .replace(/[`*_#>|~]/g, '')
    // "e se…?" é pergunta: as reticências antes do ponto final somem; no meio, viram pausa.
    .replace(/…(?=\s*[?!.])/g, '')
    .replace(/…/g, '.')
    .replace(/\s*[()[\]]\s*/g, ', ');
  if (lang === 'pt-BR') for (const [re, word] of PT_ABBREVIATIONS) t = t.replace(re, word);
  return t
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/,(\s*[,.;:!?])+/g, (m) => m.trim().slice(-1))
    .replace(/^[\s,]+|[\s,]+$/g, '')
    .trim();
}

/**
 * Divide em trechos curtos, nas pausas naturais (fim de frase, depois vírgula). Trechos
 * longos fazem alguns navegadores cortarem a fala no meio, e o Android tem limite de tamanho.
 */
export function chunks(text: string, max = 220): string[] {
  const pieces = text.match(/[^.!?;:]+[.!?;:]*\s*/g) ?? [];
  const out: string[] = [];
  let current = '';
  const push = (piece: string) => {
    if ((current + piece).trim().length > max && current.trim()) {
      out.push(current.trim());
      current = '';
    }
    current += piece;
  };
  for (const sentence of pieces) {
    if (sentence.trim().length <= max) {
      push(sentence);
      continue;
    }
    // Frase muito longa: quebra nas vírgulas e, se ainda precisar, entre palavras.
    for (const part of sentence.match(/[^,]+,?\s*/g) ?? []) {
      if (part.trim().length <= max) push(part);
      else for (const word of part.trim().split(' ')) push(`${word} `);
    }
  }
  if (current.trim()) out.push(current.trim());
  return out;
}

/** Tamanho máximo de um trecho da voz do servidor (a API aceita até 300 caracteres). */
export const SERVER_CHUNK = 220;

/**
 * Uma frase por trecho, inteira: a voz entona a frase do começo ao fim, e cada frase tem o
 * seu áudio guardado. Cortar no meio (como antes, no primeiro trecho) fazia a voz "fechar" a
 * frase onde ela não acabava; juntar uma frase que muda (um número, uma contagem) com uma
 * fixa deixava a fixa sem áudio pronto, e ela saía na voz do aparelho.
 *
 * Fim de frase é `.`, `!` ou `?` seguido de espaço (não o ponto de "2.000"). Só uma frase maior
 * que `max` é dividida, nas vírgulas e pausas dela.
 */
export function sentences(text: string, max = SERVER_CHUNK): string[] {
  const out: string[] = [];
  let start = 0;
  const add = (piece: string) => {
    const s = piece.trim();
    if (!s) return;
    if (s.length <= max) out.push(s);
    else out.push(...chunks(s, max));
  };
  for (const end of text.matchAll(/[.!?]+(?=\s|$)/g)) {
    const stop = (end.index ?? 0) + end[0].length;
    add(text.slice(start, stop));
    start = stop;
  }
  add(text.slice(start));
  return out;
}

/**
 * Os trechos que a voz do servidor pede, um áudio cada: os mesmos no app e na lista de
 * falas que gera os áudios de antemão (content/speechTexts.ts).
 */
export const serverChunks = (text: string, lang: SpeechLang = 'pt-BR') => sentences(speakable(text, lang));
