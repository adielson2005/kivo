export type Course = {
  id: string;
  name: string;
  /** Diferencia linguagem, marcação, estilo e consulta — como pede o catálogo. */
  kind: 'Linguagem de programação' | 'Linguagem de marcação' | 'Linguagem de estilo' | 'Linguagem de consulta';
  blurb: string;
  modules: number;
  status: 'in-production';
};

/** Primeiros cursos completos previstos. O conteúdo está em produção pedagógica. */
export const courses: Course[] = [
  { id: 'python', name: 'Python', kind: 'Linguagem de programação', blurb: 'Clara e versátil: dados, IA, automação e backend.', modules: 12, status: 'in-production' },
  { id: 'javascript', name: 'JavaScript', kind: 'Linguagem de programação', blurb: 'A linguagem dos navegadores — e muito além deles.', modules: 12, status: 'in-production' },
  { id: 'typescript', name: 'TypeScript', kind: 'Linguagem de programação', blurb: 'JavaScript com tipos: menos erros em projetos grandes.', modules: 8, status: 'in-production' },
  { id: 'html', name: 'HTML', kind: 'Linguagem de marcação', blurb: 'A estrutura de toda página web.', modules: 6, status: 'in-production' },
  { id: 'css', name: 'CSS', kind: 'Linguagem de estilo', blurb: 'Cores, espaços e layout responsivo.', modules: 8, status: 'in-production' },
  { id: 'sql', name: 'SQL', kind: 'Linguagem de consulta', blurb: 'Perguntas e respostas com bancos de dados.', modules: 8, status: 'in-production' },
];
