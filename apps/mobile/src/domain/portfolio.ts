/**
 * Portfólio Kivo: transforma o que o aluno concluiu numa credencial bonita e
 * compartilhável — para mostrar a um recrutador, à família ou a uma ONG parceira.
 *
 * Nada é inventado: tudo vem do progresso local. Funções puras e testáveis; a tela
 * cuida do visual e do compartilhamento.
 */

export type PortfolioInput = {
  nickname: string;
  level: number;
  xp: number;
  streak: number;
  /** Aulas concluídas (sem contar provas). */
  lessons: number;
  /** Provas aprovadas. */
  assessments: number;
  /** Fases de mini-jogos dominadas. */
  games: number;
  /** Termos de tecnologia estudados. */
  terms: number;
  /** Títulos de conquistas desbloqueadas. */
  achievements: string[];
  /** Área de foco (ex.: "Desenvolvimento") e profissão-alvo, quando houver. */
  focusArea?: string | null;
  professionName?: string | null;
  now: Date;
};

export type PortfolioStat = { label: string; value: number };

export type PortfolioSummary = {
  name: string;
  headline: string;
  tagline: string;
  stats: PortfolioStat[];
  highlights: string[];
  /** Total de itens concluídos (aulas + provas + fases). */
  completed: number;
  generatedAt: string;
};

const nf = new Intl.NumberFormat('pt-BR');

function formatDate(d: Date): string {
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }).format(d);
}

/** Uma linha curta que resume quem é o aluno, a partir do que ele fez. */
export function tagline(input: PortfolioInput): string {
  if (input.professionName) return `Em formação para ${input.professionName} com a Kivo Lab.`;
  if (input.focusArea) return `Estudando ${input.focusArea} com a Kivo Lab.`;
  return 'Aprendendo tecnologia do zero com a Kivo Lab.';
}

export function buildPortfolio(input: PortfolioInput): PortfolioSummary {
  const completed = input.lessons + input.assessments + input.games;

  const stats: PortfolioStat[] = [
    { label: 'Nível', value: input.level },
    { label: 'XP', value: input.xp },
    { label: 'Aulas', value: input.lessons },
    { label: 'Provas', value: input.assessments },
    { label: 'Jogos', value: input.games },
    { label: 'Termos', value: input.terms },
  ];

  const highlights: string[] = [];
  if (input.streak > 0) {
    highlights.push(`Sequência de ${input.streak} ${input.streak === 1 ? 'dia' : 'dias'} de estudo`);
  }
  if (input.assessments > 0) {
    highlights.push(`${input.assessments} ${input.assessments === 1 ? 'prova aprovada' : 'provas aprovadas'}`);
  }
  if (input.games > 0) {
    highlights.push(`${input.games} ${input.games === 1 ? 'fase dominada' : 'fases dominadas'} nos mini-jogos`);
  }
  // Até três conquistas em destaque.
  for (const title of input.achievements.slice(0, 3)) highlights.push(title);

  return {
    name: input.nickname.trim() || 'Estudante Kivo',
    headline: `Nível ${input.level} · ${nf.format(input.xp)} XP`,
    tagline: tagline(input),
    stats,
    highlights,
    completed,
    generatedAt: formatDate(input.now),
  };
}

/** Versão em texto puro, para compartilhar por mensagem. */
export function shareablePortfolioText(input: PortfolioInput): string {
  const p = buildPortfolio(input);
  const lines = [
    `🎓 Portfólio Kivo Lab — ${p.name}`,
    p.tagline,
    '',
    p.headline,
    `Concluí ${p.completed} ${p.completed === 1 ? 'atividade' : 'atividades'}: ${input.lessons} aulas, ${input.assessments} provas e ${input.games} fases de jogos.`,
    `Vocabulário: ${input.terms} termos de tecnologia estudados.`,
  ];
  if (p.highlights.length > 0) {
    lines.push('', 'Destaques:');
    for (const h of p.highlights) lines.push(`• ${h}`);
  }
  lines.push('', `Gerado em ${p.generatedAt} · Kivo Lab`);
  return lines.filter((l) => l !== undefined).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
