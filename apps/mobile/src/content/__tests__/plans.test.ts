import { annualSavings, features, formatBRL, planById, plans, priceFor } from '@/content/plans';

describe('planos: preços da especificação', () => {
  it('mantém os valores combinados (centavos)', () => {
    expect(plans.map((p) => [p.id, p.monthlyCents, p.annualCents])).toEqual([
      ['free', 0, 0],
      ['pro', 1490, 14900],
      ['high', 2490, 24900],
      ['max', 3990, 39900],
    ]);
  });

  it('formata em reais', () => {
    expect(formatBRL(1490)).toBe('R$ 14,90');
    expect(formatBRL(39900)).toBe('R$ 399,00');
  });

  it('mostra o preço do ciclo escolhido', () => {
    expect(priceFor(planById('pro'), 'monthly')).toEqual({ main: 'R$ 14,90', suffix: '/mês' });
    expect(priceFor(planById('pro'), 'annual')).toEqual({ main: 'R$ 149,00', suffix: '/ano', note: 'equivale a R$ 12,42/mês' });
    expect(priceFor(planById('free'), 'annual')).toEqual({ main: 'Grátis', suffix: '' });
  });

  it('o anual economiza cerca de 17% em todos os planos pagos', () => {
    for (const p of plans.filter((x) => x.monthlyCents > 0)) {
      expect(Math.round(annualSavings(p) * 100)).toBe(17);
    }
    expect(annualSavings(planById('free'))).toBe(0);
  });
});

describe('planos: o conhecimento fundamental nunca é pago', () => {
  const fundamentals = ['Profissões, roadmaps e aulas', 'Mini-jogos e avaliações', 'Dicionário completo', 'Certificados internos'];

  it.each(fundamentals)('%s está incluído em todos os planos, inclusive o Free', (label) => {
    const f = features.find((x) => x.label === label);
    expect(f).toBeDefined();
    expect(Object.values(f!.values)).toEqual([true, true, true, true]);
  });

  it('toda linha da comparação tem valor para os quatro planos', () => {
    for (const f of features) expect(Object.keys(f.values).sort()).toEqual(['free', 'high', 'max', 'pro']);
  });
});
