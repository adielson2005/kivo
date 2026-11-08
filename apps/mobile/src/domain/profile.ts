export type AgeGroup = 'kids' | 'teens' | 'adults';
export type Knowledge = 'none' | 'basic' | 'some' | 'pro';
export type Goal = 'understand' | 'build' | 'first-job' | 'switch-career' | 'deepen';
export type Interest = 'web' | 'mobile' | 'games' | 'ai' | 'security' | 'data' | 'infra' | 'design';

export const ageGroups: { id: AgeGroup; label: string; range: string; note: string }[] = [
  {
    id: 'kids',
    label: 'Crianças',
    range: 'Até 12 anos',
    note: 'Linguagem simples, atividades visuais e área dos responsáveis.',
  },
  {
    id: 'teens',
    label: 'Adolescentes',
    range: '13 a 17 anos',
    note: 'Desafios, projetos e descoberta de profissões.',
  },
  {
    id: 'adults',
    label: 'Adultos',
    range: '18 anos ou mais',
    note: 'Prática direta, aprofundamento e preparação profissional.',
  },
];

export const knowledgeOptions: { id: Knowledge; label: string; hint: string }[] = [
  { id: 'none', label: 'Nunca programei', hint: 'Começamos do zero, sem pressa.' },
  { id: 'basic', label: 'Já vi um pouco', hint: 'Sei o que é código, mas não pratiquei.' },
  { id: 'some', label: 'Já escrevo código', hint: 'Fiz exercícios ou pequenos projetos.' },
  { id: 'pro', label: 'Trabalho com tecnologia', hint: 'Quero me aprofundar ou mudar de área.' },
];

export const goalOptions: { id: Goal; label: string }[] = [
  { id: 'understand', label: 'Entender como a tecnologia funciona' },
  { id: 'build', label: 'Criar meus próprios projetos' },
  { id: 'first-job', label: 'Conseguir meu primeiro emprego na área' },
  { id: 'switch-career', label: 'Mudar de carreira' },
  { id: 'deepen', label: 'Me aprofundar no que já faço' },
];

export const interestOptions: { id: Interest; label: string }[] = [
  { id: 'web', label: 'Sites e sistemas' },
  { id: 'mobile', label: 'Apps de celular' },
  { id: 'games', label: 'Jogos' },
  { id: 'ai', label: 'Inteligência artificial' },
  { id: 'security', label: 'Segurança digital' },
  { id: 'data', label: 'Dados' },
  { id: 'infra', label: 'Redes e nuvem' },
  { id: 'design', label: 'Design de interfaces' },
];

export const dailyMinuteOptions = [5, 10, 15, 30] as const;

export function greeting(date: Date, nickname: string): string {
  const h = date.getHours();
  const base = h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const name = nickname.trim();
  return name ? `${base}, ${name}` : base;
}
