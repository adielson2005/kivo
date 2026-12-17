import { buildPortfolio, type PortfolioInput, shareablePortfolioText, tagline } from '../portfolio';

const base: PortfolioInput = {
  nickname: 'Ana',
  level: 5,
  xp: 1200,
  streak: 4,
  lessons: 8,
  assessments: 2,
  games: 6,
  terms: 15,
  achievements: ['Primeiros passos', 'Maratonista', 'Caçadora de bugs', 'Extra'],
  focusArea: 'Desenvolvimento',
  professionName: 'Desenvolvedora front-end',
  now: new Date(2026, 11, 16),
};

describe('tagline', () => {
  it('prioriza a profissão-alvo', () => {
    expect(tagline(base)).toMatch(/Desenvolvedora front-end/);
  });
  it('cai para a área quando não há profissão', () => {
    expect(tagline({ ...base, professionName: null })).toMatch(/Desenvolvimento/);
  });
  it('tem um texto padrão para quem está começando', () => {
    expect(tagline({ ...base, professionName: null, focusArea: null })).toMatch(/do zero/);
  });
});

describe('buildPortfolio', () => {
  it('resume nível, XP e totais', () => {
    const p = buildPortfolio(base);
    expect(p.name).toBe('Ana');
    expect(p.headline).toBe('Nível 5 · 1.200 XP');
    expect(p.completed).toBe(8 + 2 + 6);
    expect(p.stats.find((s) => s.label === 'Termos')?.value).toBe(15);
  });

  it('usa um nome padrão quando não há apelido', () => {
    expect(buildPortfolio({ ...base, nickname: '  ' }).name).toBe('Estudante Kivo');
  });

  it('mostra no máximo três conquistas nos destaques, além dos marcos', () => {
    const p = buildPortfolio(base);
    // sequência + provas + fases + 3 conquistas
    expect(p.highlights).toContain('Sequência de 4 dias de estudo');
    expect(p.highlights).toContain('Primeiros passos');
    expect(p.highlights).not.toContain('Extra');
  });

  it('sem atividade, não lista marcos vazios', () => {
    const p = buildPortfolio({ ...base, streak: 0, assessments: 0, games: 0, achievements: [] });
    expect(p.highlights).toHaveLength(0);
    expect(p.completed).toBe(base.lessons);
  });
});

describe('shareablePortfolioText', () => {
  it('gera um texto com nome, nível e totais', () => {
    const txt = shareablePortfolioText(base);
    expect(txt).toMatch(/Portfólio Kivo Lab — Ana/);
    expect(txt).toMatch(/Nível 5 · 1\.200 XP/);
    expect(txt).toMatch(/8 aulas, 2 provas e 6 fases/);
    expect(txt).not.toMatch(/\n\n\n/); // sem buracos de linhas em branco
  });
});
