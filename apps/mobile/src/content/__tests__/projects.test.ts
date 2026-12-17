import { projectById, projectLevels, projects } from '../projects';

describe('projetos práticos', () => {
  it('tem projetos, com ids únicos', () => {
    expect(projects.length).toBeGreaterThanOrEqual(5);
    const ids = projects.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('todo projeto está completo (resumo, passos, skills, desafio, nível válido)', () => {
    for (const p of projects) {
      expect(p.title.length).toBeGreaterThan(0);
      expect(p.summary.length).toBeGreaterThan(0);
      expect(p.steps.length).toBeGreaterThanOrEqual(3);
      expect(p.skills.length).toBeGreaterThan(0);
      expect(p.challenge.length).toBeGreaterThan(0);
      expect(p.minutes).toBeGreaterThan(0);
      expect(projectLevels).toContain(p.level);
      for (const s of p.steps) {
        expect(s.title.length).toBeGreaterThan(0);
        expect(s.detail.length).toBeGreaterThan(0);
      }
    }
  });

  it('projectById encontra e devolve undefined para id inexistente', () => {
    expect(projectById(projects[0].id)?.id).toBe(projects[0].id);
    expect(projectById('nao-existe')).toBeUndefined();
  });
});
