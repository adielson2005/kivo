import { firstJobItemCount, firstJobItemIds, firstJobSteps } from '../firstJob';

describe('trilha Primeiro Emprego', () => {
  it('tem 7 etapas, cada uma com resumo e ao menos um item', () => {
    expect(firstJobSteps).toHaveLength(7);
    for (const step of firstJobSteps) {
      expect(step.summary.length).toBeGreaterThan(0);
      expect(step.items.length).toBeGreaterThan(0);
    }
  });

  it('todo item tem título e detalhe', () => {
    for (const step of firstJobSteps) {
      for (const item of step.items) {
        expect(item.title.length).toBeGreaterThan(0);
        expect(item.detail.length).toBeGreaterThan(0);
        if (item.href !== undefined) {
          expect(typeof item.href).toBe('string');
          expect(String(item.href).startsWith('/')).toBe(true);
          expect(item.hrefLabel && item.hrefLabel.length).toBeTruthy();
        }
      }
    }
  });

  it('ids de item são únicos e batem com as contagens exportadas', () => {
    expect(new Set(firstJobItemIds).size).toBe(firstJobItemIds.length);
    expect(firstJobItemIds).toHaveLength(firstJobItemCount);
  });
});
