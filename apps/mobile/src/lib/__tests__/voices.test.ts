import { chunks, pickVoice, scoreVoice, sentences, serverChunks, speakable, type VoiceInfo } from '../voices';

const v = (identifier: string, language: string, quality = 'Default', name = identifier): VoiceInfo => ({
  identifier,
  name,
  language,
  quality,
});

describe('uma voz por idioma', () => {
  it('iPhone: a voz melhorada da língua certa, nunca a de Portugal nem as de efeito', () => {
    const voices = [
      v('com.apple.voice.compact.pt-PT.Joana', 'pt-PT', 'Enhanced', 'Joana'),
      v('com.apple.voice.compact.pt-BR.Luciana', 'pt-BR', 'Default', 'Luciana'),
      v('com.apple.voice.enhanced.pt-BR.Luciana', 'pt-BR', 'Enhanced', 'Luciana'),
      v('com.apple.eloquence.pt-BR.Rocko', 'pt-BR', 'Default', 'Rocko'),
      v('com.apple.speech.synthesis.voice.Whisper', 'en-US', 'Default', 'Whisper'),
      v('com.apple.voice.compact.en-US.Samantha', 'en-US', 'Default', 'Samantha'),
    ];
    expect(pickVoice(voices, 'pt-BR')).toBe('com.apple.voice.enhanced.pt-BR.Luciana');
    expect(pickVoice(voices, 'en-US')).toBe('com.apple.voice.compact.en-US.Samantha');
    expect(scoreVoice(voices[3], 'pt-BR')).toBeNull();
    expect(scoreVoice(voices[4], 'en-US')).toBeNull();
  });

  it('Android: prefere a voz do aparelho à que depende da internet', () => {
    const voices = [
      v('pt-br-x-afs-network', 'pt-BR'),
      v('pt-br-x-afs-local', 'pt-BR'),
      v('pt-br-x-ptd-local', 'pt-BR'),
      v('cmn-cn-x-ccc-local', 'zh-CN'),
    ];
    expect(pickVoice(voices, 'pt-BR')).toBe('pt-br-x-afs-local');
    expect(pickVoice(voices, 'zh-CN')).toBe('cmn-cn-x-ccc-local');
  });

  it('Navegador: as vozes naturais (Edge) e do Google ganham das comuns', () => {
    const voices = [
      v('Microsoft Daniel - Portuguese (Brazil)', 'pt-BR'),
      v('Microsoft Francisca Online (Natural) - Portuguese (Brazil)', 'pt-BR'),
      v('Google português do Brasil', 'pt-BR'),
      v('Google español', 'es-ES'),
      v('Google español de Estados Unidos', 'es-US'),
    ];
    expect(pickVoice(voices, 'pt-BR')).toBe('Microsoft Francisca Online (Natural) - Portuguese (Brazil)');
    expect(pickVoice(voices, 'es-ES')).toBe('Google español');
  });

  it('sem voz do idioma, deixa o padrão do sistema; a escolha não muda entre chamadas', () => {
    const voices = [v('b-voice', 'fr-FR'), v('a-voice', 'fr-FR'), v('x', 'en-US')];
    expect(pickVoice(voices, 'zh-CN')).toBeNull();
    expect(pickVoice(voices, 'fr-FR')).toBe('a-voice');
    expect(pickVoice([...voices].reverse(), 'fr-FR')).toBe('a-voice');
  });
});

describe('texto para ouvir', () => {
  it('tira o que não se fala e transforma símbolos em pausas', () => {
    expect(speakable('Entrada → processamento → saída 🚀')).toBe('Entrada, processamento, saída');
    expect(speakable('Use `print()` (função) para **mostrar**.')).toBe('Use print, função, para mostrar.');
    expect(speakable('Ex.: arroz, feijão etc. Leva 4 min')).toBe('por exemplo, arroz, feijão etcétera. Leva 4 minutos');
  });

  it('símbolos de código viram palavras, para a frase não perder o sentido', () => {
    expect(speakable('pontos = pontos + 5.')).toBe('pontos igual pontos mais 5.');
    expect(speakable('`x * 2` dobra; `n / 2` divide; `length - 1` é o último.')).toBe(
      'x vezes 2 dobra; n dividido por 2 divide; length menos 1 é o último.',
    );
    expect(speakable('if nota >= 6: aprovado. `10 == 10`, `a != b`, `30 > 25`, `2 < 3`.')).toBe(
      'if nota maior ou igual 6: aprovado. 10 igual igual 10, a diferente b, 30 maior que 25, 2 menor que 3.',
    );
    expect(speakable("Em SQL: SELECT * FROM alunos WHERE cidade = 'Recife';")).toBe(
      "Em SQL: SELECT asterisco FROM alunos WHERE cidade igual 'Recife';",
    );
    expect(speakable('Abaixo de 20%. Use preco_final. Um if/else. Escreva @ana.')).toBe(
      'Abaixo de 20 por cento. Use preco final. Um if e else. Escreva arroba ana.',
    );
    // Setas continuam sendo pausas; reticências antes da interrogação somem.
    expect(speakable('a -> b => c')).toBe('a, b, c');
    expect(speakable('Condições: e se…?')).toBe('Condições: e se?');
    expect(speakable('Espere… agora sim.')).toBe('Espere. agora sim.');
  });

  it('abreviações do português não mexem em outros idiomas', () => {
    expect(speakable('Ex.: debug', 'en-US')).toBe('Ex.: debug');
  });

  it('divide em trechos curtos nas pausas naturais, sem perder nada', () => {
    const text = 'Primeira frase curta. ' + 'palavra, '.repeat(60) + 'fim. Última frase!';
    const parts = chunks(text, 120);
    expect(parts.length).toBeGreaterThan(3);
    expect(parts.every((p) => p.length <= 120)).toBe(true);
    expect(parts.join(' ').replace(/\s+/g, ' ')).toBe(text.trim().replace(/\s+/g, ' '));
    expect(chunks('Oi.')).toEqual(['Oi.']);
    expect(chunks('')).toEqual([]);
  });
});

describe('voz do servidor: uma frase inteira por trecho', () => {
  it('nunca corta uma frase no meio, nem no ponto de um número', () => {
    const first = 'Há mais de 2.000 anos, Júlio César mandava cartas com cada letra trocada pela que vinha 3 casas depois.';
    expect(sentences(`${first} Gire a chave! Pronto?`)).toEqual([first, 'Gire a chave!', 'Pronto?']);
    expect(sentences('Sem ponto no fim')).toEqual(['Sem ponto no fim']);
    expect(sentences('')).toEqual([]);
  });

  it('a frase que muda fica separada da fixa (a fixa tem áudio pronto)', () => {
    const fixed = 'O mínimo de movimentos é 2 elevado ao número de discos, menos 1.';
    expect(serverChunks(`Em 9 movimentos; o mínimo é 7. ${fixed}`)[1]).toBe(fixed);
    expect(serverChunks(`Em 7 movimentos, o mínimo possível. ${fixed}`)[1]).toBe(fixed);
  });

  it('só divide uma frase maior que o limite, sem perder nada', () => {
    const long = `${'palavra, '.repeat(40)}fim.`;
    const parts = sentences(`Curta. ${long}`, 120);
    expect(parts[0]).toBe('Curta.');
    expect(parts.slice(1).every((p) => p.length <= 120)).toBe(true);
    expect(parts.slice(1).join(' ').replace(/\s+/g, ' ')).toBe(long.trim());
  });
});
