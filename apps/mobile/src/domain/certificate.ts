/**
 * Certificados Kivo: credenciais ganhas em marcos reais — provas aprovadas e a conclusão
 * dos Fundamentos. Cada um traz um código de verificação derivado de forma determinística
 * do próprio certificado (o mesmo certificado gera sempre o mesmo código), para conferência
 * quando a verificação online estiver disponível.
 *
 * Funções puras e testáveis. Nada é inventado: sem marco concluído, não há certificado.
 */

export type Certificate = {
  id: string;
  title: string;
  subtitle: string;
  /** Data de conclusão (ISO). */
  date: string;
  /** Código de verificação no formato KVO-XXXX-XXXX. */
  code: string;
};

export type CertificateInput = {
  /** Nome que aparece no certificado. */
  name: string;
  /** Provas aprovadas: id, título e data (ISO). */
  assessments: { id: string; title: string; date: string }[];
  /** Fundamentos concluídos e quando (ISO), se concluídos. */
  fundamentalsDate?: string | null;
};

/** Hash estável (djb2) de uma string — base para o código de verificação. */
export function hashCode(input: string): number {
  let h = 5381;
  for (let i = 0; i < input.length; i++) h = (h * 33) ^ input.charCodeAt(i);
  return h >>> 0;
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem 0/O/1/I para não confundir

function encode(n: number, len: number): string {
  let out = '';
  let x = n;
  for (let i = 0; i < len; i++) {
    out = ALPHABET[x % ALPHABET.length] + out;
    x = Math.floor(x / ALPHABET.length);
  }
  return out;
}

/**
 * Código de verificação determinístico para um certificado. Deriva de id + nome + data, então
 * o mesmo certificado da mesma pessoa gera sempre o mesmo código.
 */
export function certCode(id: string, name: string, date: string): string {
  const seed = `${id}|${name.trim().toLowerCase()}|${date.slice(0, 10)}`;
  const h = hashCode(seed);
  const a = encode(h, 4);
  const b = encode(hashCode(seed + '|2'), 4);
  return `KVO-${a}-${b}`;
}

/** Certificados ganhos, do mais recente para o mais antigo. */
export function earnedCertificates(input: CertificateInput): Certificate[] {
  const name = input.name.trim() || 'Estudante Kivo';
  const list: Certificate[] = [];

  if (input.fundamentalsDate) {
    list.push({
      id: 'fundamentos',
      title: 'Fundamentos da Tecnologia',
      subtitle: 'Concluiu a trilha de Fundamentos da Kivo Lab',
      date: input.fundamentalsDate,
      code: certCode('fundamentos', name, input.fundamentalsDate),
    });
  }

  for (const a of input.assessments) {
    list.push({
      id: a.id,
      title: a.title,
      subtitle: 'Aprovado na avaliação da Kivo Lab',
      date: a.date,
      code: certCode(a.id, name, a.date),
    });
  }

  return list.sort((x, y) => new Date(y.date).getTime() - new Date(x.date).getTime());
}

/** Texto para compartilhar um certificado. */
export function certificateShareText(name: string, cert: Certificate): string {
  return (
    `🎓 Certificado Kivo Lab\n` +
    `${name.trim() || 'Estudante Kivo'} — ${cert.title}\n` +
    `${cert.subtitle}.\n` +
    `Código de verificação: ${cert.code}`
  );
}
