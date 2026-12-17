import { certCode, certificateShareText, earnedCertificates, hashCode } from '../certificate';

describe('certCode', () => {
  it('é determinístico: mesmo certificado, mesmo código', () => {
    const a = certCode('prova-1', 'Ana', '2026-12-16T10:00:00.000Z');
    const b = certCode('prova-1', 'ana', '2026-12-16T23:59:00.000Z'); // mesmo dia, caixa diferente
    expect(a).toBe(b);
    expect(a).toMatch(/^KVO-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  });

  it('muda com o id, o nome ou a data', () => {
    const base = certCode('prova-1', 'Ana', '2026-12-16');
    expect(certCode('prova-2', 'Ana', '2026-12-16')).not.toBe(base);
    expect(certCode('prova-1', 'Bia', '2026-12-16')).not.toBe(base);
    expect(certCode('prova-1', 'Ana', '2026-12-17')).not.toBe(base);
  });

  it('não usa caracteres ambíguos (0 O 1 I)', () => {
    for (let i = 0; i < 50; i++) {
      const code = certCode(`p-${i}`, `Pessoa ${i}`, '2026-12-16');
      expect(code.slice(4)).not.toMatch(/[01OI]/);
    }
  });
});

describe('hashCode', () => {
  it('é estável e não-negativo', () => {
    expect(hashCode('kivo')).toBe(hashCode('kivo'));
    expect(hashCode('kivo')).toBeGreaterThanOrEqual(0);
  });
});

describe('earnedCertificates', () => {
  it('sem marcos, não há certificado', () => {
    expect(earnedCertificates({ name: 'Ana', assessments: [] })).toHaveLength(0);
  });

  it('inclui Fundamentos e provas, do mais recente ao mais antigo', () => {
    const certs = earnedCertificates({
      name: 'Ana',
      fundamentalsDate: '2026-12-10T10:00:00.000Z',
      assessments: [
        { id: 'p1', title: 'Prova 1', date: '2026-12-01T10:00:00.000Z' },
        { id: 'p2', title: 'Prova 2', date: '2026-12-15T10:00:00.000Z' },
      ],
    });
    expect(certs.map((c) => c.id)).toEqual(['p2', 'fundamentos', 'p1']);
    expect(certs[0].code).toMatch(/^KVO-/);
  });

  it('usa nome padrão quando vazio', () => {
    const [cert] = earnedCertificates({ name: '  ', fundamentalsDate: '2026-12-10', assessments: [] });
    expect(cert.code).toBe(certCode('fundamentos', 'Estudante Kivo', '2026-12-10'));
  });
});

describe('certificateShareText', () => {
  it('traz nome, título e código', () => {
    const [cert] = earnedCertificates({ name: 'Ana', fundamentalsDate: '2026-12-10', assessments: [] });
    const txt = certificateShareText('Ana', cert);
    expect(txt).toMatch(/Ana/);
    expect(txt).toMatch(/Fundamentos/);
    expect(txt).toMatch(cert.code);
  });
});
