import { freshOrder, sample, seeded, setRandomForTests, shuffled, withShuffledOptions } from '@/lib/random';

describe('sorteio (lib/random)', () => {
  afterEach(() => setRandomForTests(null));

  it('nos testes, sem sorteio: a ordem do conteúdo', () => {
    expect(shuffled([1, 2, 3])).toEqual([1, 2, 3]);
    expect(freshOrder('fase', 3)).toEqual([0, 1, 2]);
  });

  it('embaralha sem perder nem repetir itens', () => {
    setRandomForTests(seeded(7));
    const list = Array.from({ length: 20 }, (_, i) => i);
    const out = shuffled(list);
    expect([...out].sort((a, b) => a - b)).toEqual(list);
    expect(out).not.toEqual(list);
  });

  it('a mesma semente dá o mesmo sorteio', () => {
    setRandomForTests(seeded(42));
    const a = shuffled([1, 2, 3, 4, 5, 6]);
    setRandomForTests(seeded(42));
    expect(shuffled([1, 2, 3, 4, 5, 6])).toEqual(a);
  });

  it('a fase nunca começa pelo mesmo desafio da vez anterior', () => {
    setRandomForTests(seeded(3));
    let last = -1;
    for (let i = 0; i < 50; i++) {
      const order = freshOrder('robot:fase-1', 3);
      expect(order).toHaveLength(3);
      expect(order[0]).not.toBe(last);
      last = order[0];
    }
  });

  it('sorteia n itens sem repetir e embaralha as alternativas', () => {
    setRandomForTests(seeded(5));
    const picked = sample('pratica', ['a', 'b', 'c', 'd', 'e'], 3);
    expect(new Set(picked).size).toBe(3);
    expect(sample('pratica', ['a'], 3)).toEqual(['a']);
    const item = { correct: 'b', options: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }] };
    const turned = withShuffledOptions(item);
    expect(turned.correct).toBe('b');
    expect(turned.options.map((o) => o.id).sort()).toEqual(['a', 'b', 'c', 'd']);
  });
});
