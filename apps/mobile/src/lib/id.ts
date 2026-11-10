/**
 * Identificadores. Toda ação de aprendizagem ganha um UUID no aparelho: é ele que
 * torna o envio ao servidor idempotente (reenviar o mesmo evento não conta de novo).
 */

const HEX = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));

type RandomSource = { getRandomValues?: (bytes: Uint8Array) => Uint8Array };

function randomBytes(n: number): Uint8Array {
  const bytes = new Uint8Array(n);
  const source = (globalThis as { crypto?: RandomSource }).crypto;
  if (source?.getRandomValues) source.getRandomValues(bytes);
  else for (let i = 0; i < n; i++) bytes[i] = Math.floor(Math.random() * 256);
  return bytes;
}

function format(bytes: Uint8Array, version: number): string {
  bytes[6] = (bytes[6] & 0x0f) | (version << 4);
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const h = Array.from(bytes, (b) => HEX[b]).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** UUID v4 aleatório. */
export function uuid(): string {
  return format(randomBytes(16), 4);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (value: string) => UUID.test(value);

/**
 * UUID estável derivado de um texto — para os ids antigos do app (de antes dos UUIDs):
 * o mesmo id antigo vira sempre o mesmo UUID, então reenviar não duplica no servidor.
 */
export function uuidFrom(text: string): string {
  const bytes = new Uint8Array(16);
  for (let block = 0; block < 4; block++) {
    // FNV-1a de 32 bits, com uma semente diferente para cada quarto do UUID.
    let h = 0x811c9dc5 ^ Math.imul(block + 1, 0x9e3779b9);
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    for (let k = 0; k < 4; k++) bytes[block * 4 + k] = (h >>> (k * 8)) & 0xff;
  }
  return format(bytes, 8);
}
