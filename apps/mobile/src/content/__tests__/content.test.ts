import { parseTerms } from '@/domain/richText';

import { algorithmLevels } from '../algorithmLevels';
import { bugHuntLevels } from '../bugHuntLevels';
import { completeCodeLevels } from '../completeCodeLevels';
import { concepts } from '../concepts';
import { databaseLevels } from '../databaseLevels';
import { terms } from '../dictionary';
import { games } from '../games';
import { gradedSteps, lessons, passMark } from '../lessons';
import { lightningRounds } from '../lightningRounds';
import { assessmentsOf, bundled, lessonById, professionById, termById } from '../live';
import { memoryLevels } from '../memoryLevels';
import { professions } from '../professions';
import { quickChallenges } from '../quickChallenges';
import { allNodes, fundamentalsRoadmap, nodeStatuses, roadmapFor } from '../roadmaps';

const assessmentList = assessmentsOf(bundled);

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
          'analogy' in s ? (s.analogy ?? '') : '',
          'whereToUse' in s ? s.whereToUse : '',
          'explanation' in s ? s.explanation : '',
          'hint' in s ? (s.hint ?? '') : '',
          'statement' in s ? s.statement : '',
          s.say ?? '',
          ...('options' in s ? s.options.map((o) => o.feedback ?? '') : []),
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

  it('avaliações têm nota mínima coerente com o que a abertura promete', () => {
    for (const l of assessmentList) {
      expect(l.passRatio).toBeGreaterThan(0);
      const intro = l.steps[0];
      if (intro.kind !== 'intro') throw new Error('sem abertura');
      expect(intro.outline.join(' ')).toContain(`${gradedSteps(l).length} questões`);
      expect(intro.outline.join(' ')).toContain(`${passMark(l)} acertos`);
    }
  });

  it('nota de corte sem erro de arredondamento (7 de 10 com 70%)', () => {
    expect(passMark(lessonById('prova-fundamentos')!)).toBe(7);
    expect(passMark(lessonById('checkpoint-logica')!)).toBe(4);
  });

  it('há pelo menos 6 provas, e as questões são numeradas certinho', () => {
    expect(assessmentList.length).toBeGreaterThanOrEqual(6);
    for (const l of assessmentList) {
      const qs = gradedSteps(l);
      qs.forEach((q, i) => expect(q.eyebrow).toBe(`Questão ${i + 1} de ${qs.length}`));
    }
  });

  it('aulas guiam quem tem dificuldade: fala do mascote, outro jeito de explicar e dica', () => {
    for (const l of lessons.filter((x) => x.kind === 'lesson')) {
      for (const s of l.steps) {
        if (s.kind === 'explain') {
          expect(s.say).toBeTruthy();
          expect(s.analogy).toBeTruthy();
        }
        if (s.kind === 'choice' || s.kind === 'truefalse' || s.kind === 'order') expect(s.hint).toBeTruthy();
      }
      expect(l.assessmentId && lessonById(l.assessmentId)?.kind).toBe('assessment');
    }
  });
});

describe('roadmaps', () => {
  it('alvos de jogos apontam para fases reais', () => {
    const ids = {
      algorithm: algorithmLevels.map((l) => l.id),
      'bug-hunt': bugHuntLevels.map((l) => l.id),
      'complete-code': completeCodeLevels.map((l) => l.id),
      memory: memoryLevels.map((l) => l.id),
      lightning: lightningRounds.map((l) => l.id),
      database: databaseLevels.map((l) => l.id),
    };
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

describe('novos jogos', () => {
  it('seis jogos jogáveis, cada um com rota', () => {
    const playable = games.filter((g) => g.status === 'available');
    expect(playable.map((g) => g.id).sort()).toEqual(['algorithm', 'bug-hunt', 'complete-code', 'database', 'lightning', 'memory']);
    for (const g of playable) expect(g.href).toBeTruthy();
  });

  it('Complete o Código: toda resposta está no banco de peças, sem peça repetida', () => {
    for (const l of completeCodeLevels) {
      expect(new Set(l.bank).size).toBe(l.bank.length);
      for (const a of l.answers) expect(l.bank).toContain(a);
      expect(l.bank.length).toBeGreaterThan(l.answers.length);
      expect(concepts[l.conceptId]).toBeDefined();
    }
  });

  it('Memória Tecnológica: termos do dicionário existem e pares são únicos', () => {
    for (const l of memoryLevels) {
      expect(new Set(l.pairs.map((p) => p.id)).size).toBe(l.pairs.length);
      for (const p of l.pairs) if (p.termId) expect(termById(p.termId)).toBeDefined();
    }
  });

  it('Desafio Relâmpago: resposta válida, conceito conhecido e termos marcados existentes', () => {
    for (const r of lightningRounds) {
      expect(r.questions).toHaveLength(5);
      for (const q of r.questions) {
        expect(q.options.map((o) => o.id)).toContain(q.correct);
        expect(concepts[q.conceptId]).toBeDefined();
        for (const m of q.explanation.matchAll(/\[\[([a-z0-9-]+)/g)) expect(termById(m[1])).toBeDefined();
      }
    }
  });
});

describe('Banco de Dados', () => {
  it('cada resposta aponta para linhas reais, sem repetir, e cada linha tem uma célula por coluna', () => {
    for (const l of databaseLevels) {
      const ids = l.table.rows.map((r) => r.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const r of l.table.rows) expect(r.cells).toHaveLength(l.table.columns.length);
      expect(concepts[l.conceptId]).toBeDefined();
      for (const q of l.queries) {
        expect(new Set(q.rows).size).toBe(q.rows.length);
        for (const id of q.rows) expect(ids).toContain(id);
        expect(q.sql).toContain(`FROM ${l.table.name}`);
      }
    }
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

  it('interpreta **destaque**', () => {
    expect(parseTerms('Guarde: **passos em ordem**.')).toEqual([
      { text: 'Guarde: ' },
      { text: 'passos em ordem', strong: true },
      { text: '.' },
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
