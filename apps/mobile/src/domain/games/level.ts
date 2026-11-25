/** O que toda fase dos jogos de lógica tem: nome, XP e a abertura (conceito, história, fecho). */
export type BaseLevel = {
  id: string;
  title: string;
  xp: number;
  concept: string;
  conceptId: string;
  story: string;
  success: string;
};
