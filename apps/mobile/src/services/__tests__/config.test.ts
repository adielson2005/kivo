import { Platform } from 'react-native';

import { apiEnabled, apiUrl, setApiUrl } from '../config';

afterEach(() => {
  jest.restoreAllMocks();
  setApiUrl(null);
});

describe('endereço da API', () => {
  it('endereço completo: barras do fim saem', () => {
    setApiUrl('https://kivo-api.onrender.com/');
    expect(apiUrl()).toBe('https://kivo-api.onrender.com');
    expect(apiEnabled()).toBe(true);
  });

  it('sem endereço: o app funciona só no aparelho', () => {
    setApiUrl('  ');
    expect(apiUrl()).toBeNull();
    expect(apiEnabled()).toBe(false);
  });

  it('"same-origin" no site: chamadas relativas, no mesmo domínio (Vercel Services)', () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    setApiUrl('same-origin');
    expect(apiUrl()).toBe('');
    expect(apiEnabled()).toBe(true);
  });

  it('"same-origin" no celular não faz sentido: fica sem API', () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    setApiUrl('same-origin');
    expect(apiEnabled()).toBe(false);
  });
});
