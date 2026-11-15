import { spoken, withoutXp, withXp } from '@/domain/spoken';
import { serverChunks } from '@/lib/voices';

import { terms } from '../dictionary';
import { lessons } from '../lessons';
import { speechChunks } from '../speechTexts';

type Fs = { writeFileSync(path: string, data: string, encoding: 'utf8'): void };
const fs = jest.requireActual<Fs>('fs');

/** Mesmo limite da API (KIVO_TTS_MAX_CHARS, padrão 300). */
const API_MAX_CHARS = 300;

describe('lista de falas (áudios da Dora gerados de antemão)', () => {
  const list = speechChunks();

  it('cobre o conteúdo, em trechos que a API aceita', () => {
    expect(list.length).toBeGreaterThan(500);
    for (const { lang, text } of list) {
      expect(['pt-BR', 'en-US', 'es-ES', 'fr-FR', 'zh-CN']).toContain(lang);
      expect(text.trim()).toBe(text);
      expect(text.length).toBeGreaterThan(0);
      expect(text.length).toBeLessThanOrEqual(API_MAX_CHARS);
    }
    expect(new Set(list.map((s) => `${s.lang}|${s.text}`)).size).toBe(list.length);
  });

  it('tem os mesmos trechos que o botão "Ouvir" pede', () => {
    const has = (lang: string, text: string) => list.some((s) => s.lang === lang && s.text === text);
    const term = terms[0];
    for (const chunk of serverChunks(spoken.term.simple(term))) expect(has('pt-BR', chunk)).toBe(true);
    expect(has('en-US', term.translations.en)).toBe(true);
    expect(has('zh-CN', term.translations.zh.hanzi)).toBe(true);
    // A primeira etapa da primeira aula começa pelo título.
    expect(list.some((s) => s.lang === 'pt-BR' && s.text.startsWith(lessons[0].title))).toBe(true);
    expect(has('pt-BR', spoken.sample)).toBe(true);
  });

  it('o XP fica na tela, mas não na fala', () => {
    expect(withXp('Bug corrigido!', 15)).toBe('Bug corrigido! +15 XP');
    expect(withXp('Bug corrigido!', 0)).toBe('Bug corrigido!');
    expect(spoken.feedback(withXp('Bug corrigido!', 15), 'Boa.')).toBe('Bug corrigido! Boa.');
    expect(spoken.feedback('Dica', 'Olhe de novo.')).toBe('Dica. Olhe de novo.');
    expect(withoutXp('Funcionou! +20 XP')).toBe('Funcionou!');
  });

  // Gera o arquivo para `python -m kivo_api.speech_warm` (ver docs/deploy.md).
  const out = process.env.SPEECH_TEXTS_OUT;
  (out ? it : it.skip)('grava a lista em SPEECH_TEXTS_OUT', () => {
    fs.writeFileSync(out as string, JSON.stringify(list, null, 1), 'utf8');
  });
});
