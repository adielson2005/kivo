import { parseTerms } from '@/domain/richText';

import { algorithmLevels } from '../algorithmLevels';
import { bugHuntLevels } from '../bugHuntLevels';
import { concepts } from '../concepts';
import { termById, terms } from '../dictionary';
import { lessons } from '../lessons';
import { professionById, professions } from '../professions';
import { quickChallenges } from '../quickChallenges';
import { allNodes, fundamentalsRoadmap, nodeStatuses, roadmapFor } from '../roadmaps';

/**
 * Integridade do conteúdo: a mesma validação que o painel administrativo fará
 * antes de publicar (campos obrigatórios, referências e respostas consistentes).
 */
describe('dicionário', () => {
  it('ids únicos e campos obrigatórios', () => {
    expect(new Set(terms.map((t) => t.id)).size).toBe(terms.length);
    for (const t of terms) {
      expect(t.simple && t.technical && t.example).toBeTruthy();
      expect(t.translations.zh.hanzi && t.translations.zh.pinyin).toBeTruthy();
    }
  });

  it('termos e profissões relacionados existem', () => {
    for (const t of terms) {
      for (const r of t.related) expect(termById(r)).toBeDefined();
      for (const p of t.professions) expect(professionById(p)).toBeDefined();
    }
  });
});

describe('aulas', () => {
  it('termos marcados no texto existem no dicionário', () => {
    for (const l of lessons) {
      for (const s of l.steps) {
        const texts = [
          'body' in s ? s.body : '',
          'technical' in s ? (s.technical ?? '') : '',
          'whereToUse' in s ? s.whereToUse : '',
        ];
        for (const text of texts) {
          const marked = [...text.matchAll(/\[\[([a-z0-9-]+)/g)].map((m) => m[1]);
          for (const id of marked) expect(termById(id)).toBeDefined();
        }
      }
    }
  });

  it('respostas corretas existem e conceitos são conhecidos', () => {
    for (const l of lessons) {
      for (const s of l.steps) {
        if (s.kind === 'choice') {
          expect(s.options.map((o) => o.id)).toContain(s.correct);
          expect(concepts[s.conceptId]).toBeDefined();
        }
        if (s.kind === 'order') {
          expect([...s.solution].sort()).toEqual(s.items.map((i) => i.id).sort());
          expect(s.solution).not.toEqual(s.items.map((i) => i.id));
        }
        if (s.kind === 'truefalse') expect(concepts[s.conceptId]).toBeDefined();
      }
    }
  });

  it('seguem a estrutura didática: começa com objetivo e termina com revisão', () => {
    for (const l of lessons) {
      expect(l.steps[0].kind).toBe('intro');
      expect(l.steps.at(-1)?.kind).toBe('summary');
    }
  });

  it('avaliações têm nota mínima', () => {
    for (const l of lessons.filter((x) => x.kind === 'assessment')) expect(l.passRatio).toBeGreaterThan(0);
  });
});

describe('roadmaps', () => {
  it('alvos de jogos apontam para fases reais', () => {
    const ids = { algorithm: algorithmLevels.map((l) => l.id), 'bug-hunt': bugHuntLevels.map((l) => l.id) };
    for (const n of allNodes(fundamentalsRoadmap)) {
      if (n.target?.type === 'game') {
        const known = ids[n.target.id as keyof typeof ids];
        for (const lv of n.target.levels) expect(known).toContain(lv);
      }
      if (n.target?.type === 'lesson') expect(lessons.map((l) => l.id)).toContain(n.target.id);
    }
  });

  it('toda profissão tem roadmap que começa pelos Fundamentos', () => {
    expect(professions.length).toBeGreaterThanOrEqual(50);
    for (const p of professions) {
      const r = roadmapFor(p.id)!;
      expect(r.stages[0].id).toBe('fund-1');
      expect(r.stages.length).toBeGreaterThan(1);
    }
  });

  it('marca exatamente um nó como "você está aqui"', () => {
    const s = nodeStatuses(fundamentalsRoadmap, {});
    expect(Object.values(s).filter((x) => x === 'current')).toHaveLength(1);
    expect(s['f-algoritmos']).toBe('current');
    const after = nodeStatuses(fundamentalsRoadmap, { 'f-algoritmos': 'x' });
    expect(after['f-sequencia']).toBe('current');
  });

  it('respeita o ponto de entrada do diagnóstico sem bloquear os anteriores', () => {
    const s = nodeStatuses(fundamentalsRoadmap, {}, 'f-bugs');
    expect(s['f-bugs']).toBe('current');
    expect(s['f-algoritmos']).toBe('available');
  });
});

describe('desafios rápidos e marcação de termos', () => {
  it('cada desafio tem resposta válida', () => {
    for (const q of quickChallenges) expect(q.options.map((o) => o.id)).toContain(q.correct);
  });

  it('interpreta código inline com crases', () => {
    expect(parseTerms('Use `>=` para comparar.')).toEqual([
      { text: 'Use ' },
      { text: '>=', code: true },
      { text: ' para comparar.' },
    ]);
  });

  it('interpreta [[id|texto]]', () => {
    expect(parseTerms('Um [[algoritmo]] e uma [[variavel|variável]].')).toEqual([
      { text: 'Um ' },
      { text: 'algoritmo', termId: 'algoritmo' },
      { text: ' e uma ' },
      { text: 'variável', termId: 'variavel' },
      { text: '.' },
    ]);
  });
});
