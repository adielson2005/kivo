/**
 * Relatório semanal para o responsável (plano Família): um resumo claro e acolhedor do que
 * a criança ou adolescente fez na semana. Só dados do progresso local — nada é inventado,
 * nada sai do aparelho sem o responsável compartilhar.
 *
 * Funções puras e testáveis.
 */
export type FamilyReportInput = {
  childName: string;
  now: Date;
  /** Meta de dias de estudo na semana. */
  goalDays: number;
  /** Dias distintos estudados na semana. */
  studiedDays: number;
  /** XP somado em 7 dias. */
  xpThisWeek: number;
  /** Sequência de dias. */
  streak: number;
  /** Totais acumulados. */
  lessons: number;
  games: number;
  terms: number;
  /** Próximo passo da trilha e área de foco, quando houver. */
  nextStep?: string | null;
  area?: string | null;
  /** Conquistas desbloqueadas nos últimos 7 dias. */
  achievementsThisWeek: number;
};

export type FamilyReport = {
  title: string;
  period: string;
  onTrack: boolean;
  highlights: string[];
  encouragement: string;
  shareText: string;
};

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

function formatDate(d: Date): string {
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long' }).format(d);
}

export function buildFamilyReport(input: FamilyReportInput): FamilyReport {
  const name = input.childName.trim() || 'A criança';
  const onTrack = input.studiedDays >= input.goalDays;

  const weekStart = new Date(input.now.getTime() - 6 * 86_400_000);
  const period = `${formatDate(weekStart)} a ${formatDate(input.now)}`;

  const highlights: string[] = [
    `Estudou em ${plural(input.studiedDays, 'dia', 'dias')} (meta: ${input.goalDays}).`,
    `Somou ${plural(input.xpThisWeek, 'ponto de XP', 'pontos de XP')} na semana.`,
  ];
  if (input.streak > 0) highlights.push(`Está com uma sequência de ${plural(input.streak, 'dia', 'dias')} seguidos.`);
  if (input.achievementsThisWeek > 0) {
    highlights.push(`Desbloqueou ${plural(input.achievementsThisWeek, 'nova conquista', 'novas conquistas')}.`);
  }
  if (input.nextStep) highlights.push(`Próximo passo: ${input.nextStep}${input.area ? ` (${input.area})` : ''}.`);

  let encouragement: string;
  if (input.xpThisWeek === 0) {
    encouragement = `${name} não estudou esta semana. Que tal combinarem juntos um horário curto e fixo? Dez minutos por dia já fazem diferença.`;
  } else if (onTrack) {
    encouragement = `${name} bateu a meta da semana — constância é o que mais importa nessa idade. Vale reconhecer o esforço!`;
  } else {
    encouragement = `${name} está no caminho. Um incentivo de casa ajuda a fechar a meta: celebrem cada dia estudado, não só o resultado.`;
  }

  const shareText = [
    `📋 Relatório Kivo Lab — ${name}`,
    period,
    '',
    ...highlights.map((h) => `• ${h}`),
    '',
    encouragement,
  ].join('\n');

  return {
    title: `Semana de ${name}`,
    period,
    onTrack,
    highlights,
    encouragement,
    shareText,
  };
}
