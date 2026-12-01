/**
 * CPF e ID público — as mesmas regras e mensagens da API (services/api/src/kivo_api/documents.py).
 * O app confere antes de enviar; o servidor, de novo. O CPF nunca é guardado no aparelho.
 */

export const onlyDigits = (value: string) => value.replace(/\D/g, '');

/** Máscara enquanto digita: 529.982.247-25. */
export function formatCpf(value: string): string {
  const d = onlyDigits(value).slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

function checkDigit(digits: string): number {
  const weight = digits.length + 1;
  const total = [...digits].reduce((sum, d, i) => sum + Number(d) * (weight - i), 0);
  const rest = total % 11;
  return rest < 2 ? 0 : 11 - rest;
}

/** A mensagem do erro, ou null se o CPF é válido (dígitos verificadores certos). */
export function cpfError(value: string): string | null {
  const cpf = onlyDigits(value);
  if (!cpf) return 'Informe o seu CPF.';
  if (cpf.length !== 11) return 'O CPF tem 11 números.';
  if (cpf === cpf[0].repeat(11)) return 'Esse CPF não é válido. Confira os números.';
  if (checkDigit(cpf.slice(0, 9)) !== Number(cpf[9]) || checkDigit(cpf.slice(0, 10)) !== Number(cpf[10])) {
    return 'Esse CPF não é válido. Confira os números.';
  }
  return null;
}

/** ID público com espaços, para ler e ditar: 482 139 075. */
export function formatPublicId(id: number | null | undefined): string {
  if (!id) return '';
  const s = String(id);
  return `${s.slice(0, 3)} ${s.slice(3, 6)} ${s.slice(6)}`;
}

/** O que a busca entende: 9 números é ID; o resto, o começo do @usuário (3 letras ou mais). */
export function searchKind(query: string): 'id' | 'username' | 'short' {
  const text = query.trim();
  const digits = onlyDigits(text);
  if (digits.length === 9 && /^[\d\s.\-#]+$/.test(text)) return 'id';
  return text.replace(/^@+/, '').length >= 3 ? 'username' : 'short';
}
