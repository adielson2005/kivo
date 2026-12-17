import { buildFamilyReport, type FamilyReportInput } from '../familyReport';

const base: FamilyReportInput = {
  childName: 'Léo',
  now: new Date(2026, 11, 16),
  goalDays: 4,
  studiedDays: 4,
  xpThisWeek: 320,
  streak: 5,
  lessons: 8,
  games: 6,
  terms: 12,
  nextStep: 'Condições (se / senão)',
  area: 'Desenvolvimento',
  achievementsThisWeek: 2,
};

describe('buildFamilyReport', () => {
  it('marca meta batida e elogia a constância', () => {
    const r = buildFamilyReport(base);
    expect(r.onTrack).toBe(true);
    expect(r.title).toMatch(/Léo/);
    expect(r.encouragement).toMatch(/bateu a meta/i);
    expect(r.highlights.some((h) => h.includes('4 dias'))).toBe(true);
    expect(r.highlights.some((h) => h.includes('sequência de 5 dias'))).toBe(true);
    expect(r.highlights.some((h) => h.includes('Próximo passo'))).toBe(true);
  });

  it('quando não estudou, sugere combinar um horário', () => {
    const r = buildFamilyReport({ ...base, studiedDays: 0, xpThisWeek: 0, streak: 0, achievementsThisWeek: 0 });
    expect(r.onTrack).toBe(false);
    expect(r.encouragement).toMatch(/não estudou/i);
  });

  it('abaixo da meta, incentiva sem cobrar resultado', () => {
    const r = buildFamilyReport({ ...base, studiedDays: 2, xpThisWeek: 90 });
    expect(r.onTrack).toBe(false);
    expect(r.encouragement).toMatch(/caminho/i);
  });

  it('usa nome padrão quando vazio e monta texto de compartilhar', () => {
    const r = buildFamilyReport({ ...base, childName: '  ' });
    expect(r.title).toMatch(/A criança/);
    expect(r.shareText).toMatch(/Relatório Kivo Lab/);
    expect(r.shareText).toMatch(/•/);
  });
});
