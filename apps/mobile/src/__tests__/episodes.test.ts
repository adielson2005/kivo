import { episodePlans } from '@/content/episodes';
import { speechChunks } from '@/content/speechTexts';
import { areas, lessonOrder, themes } from '@/content/themes';
import { subjects, videoLessons, videosOf } from '@/content/videoLessons';
import { boardTerms, captionSentences, captionWords, spokenWords, toneOf } from '@/domain/captions';
import { buildEpisode, emptyScore, episodeSeconds, pauseFeedback, pauseText, rankOf, scoreAnswer } from '@/domain/episode';
import type { AgeGroup } from '@/domain/profile';
import { serverChunks } from '@/lib/voices';

const AGES: AgeGroup[] = ['kids', 'teens', 'adults'];
const aulas = videoLessons.filter((v) => v.kind === 'aula');

describe('temas', () => {
  it('cada aula está em exatamente um tema da sua matéria, e a introdução abre a matéria', () => {
    const all = themes.flatMap((t) => t.lessons);
    expect(new Set(all).size).toBe(all.length);
    expect([...all].sort()).toEqual(aulas.map((v) => v.id).sort());
    for (const t of themes) for (const id of t.lessons) expect(id.startsWith(`${t.subject}-`)).toBe(true);
    for (const s of subjects) {
      expect(videosOf(s.id, 'aula').map((v) => v.id)).toEqual(lessonOrder(s.id));
      expect(lessonOrder(s.id)[0]).toBe(`${s.id}-aula`);
    }
  });

  it('as áreas cobrem todas as matérias, uma vez cada', () => {
    const listed = areas.flatMap((a) => a.subjects);
    expect([...listed].sort()).toEqual(subjects.map((s) => s.id).sort());
  });
});

describe('episódios', () => {
  it('toda aula tem roteiro de episódio, com exemplo prático, erro comum, vida real e dica', () => {
    expect(Object.keys(episodePlans).sort()).toEqual(aulas.map((v) => v.id).sort());
    for (const plan of Object.values(episodePlans)) {
      expect(plan.practice.scenes.length).toBeGreaterThanOrEqual(3);
      for (const sc of [plan.mistake, plan.real, plan.tip, ...plan.practice.scenes]) expect(sc.say.length).toBeGreaterThan(30);
    }
  });

  it('cada episódio dura de 3 a 5 minutos, em qualquer idade', () => {
    for (const v of aulas) {
      for (const age of AGES) {
        const minutes = episodeSeconds(buildEpisode(v, age), age) / 60;
        expect(minutes).toBeGreaterThanOrEqual(3);
        expect(minutes).toBeLessThanOrEqual(5);
      }
    }
  });

  it('cada idade tem a sua dinâmica', () => {
    const v = aulas[0];
    const modes = (age: AgeGroup) => buildEpisode(v, age).beats.flatMap((b) => (b.kind === 'pause' ? [b.mode] : []));
    expect(modes('kids').every((m) => m === 'mission')).toBe(true);
    expect(modes('teens').filter((m) => m === 'flash')).toHaveLength(3);
    expect(modes('adults').every((m) => m === 'think')).toBe(true);
    const says = (age: AgeGroup) => buildEpisode(v, age).beats.flatMap((b) => (b.kind === 'scene' ? [b.scene.say] : []));
    expect(says('adults')).toContain(episodePlans[v.id].tip.say);
    expect(says('kids')).not.toContain(episodePlans[v.id].tip.say);
  });

  it('curiosidades continuam curtas: só as cenas', () => {
    const curiosity = videoLessons.find((v) => v.kind === 'curiosidade')!;
    const ep = buildEpisode(curiosity, 'teens');
    expect(ep.beats).toHaveLength(curiosity.scenes.length);
    expect(ep.chapters).toHaveLength(1);
  });

  it('tudo o que os episódios falam tem áudio pronto na voz do app', () => {
    const list = new Set(speechChunks().filter((t) => t.lang === 'pt-BR').map((t) => t.text));
    for (const v of aulas) {
      for (const age of AGES) {
        for (const beat of buildEpisode(v, age).beats) {
          const texts =
            beat.kind === 'scene'
              ? [beat.scene.say]
              : beat.kind === 'pause'
                ? [pauseText(beat), pauseFeedback(beat.check, age, 'right'), pauseFeedback(beat.check, age, 'wrong'), ...(beat.mode === 'flash' ? [pauseFeedback(beat.check, age, 'timeout')] : [])]
                : [];
          for (const text of texts) for (const chunk of serverChunks(text)) expect([v.id, age, list.has(chunk) ? 'ok' : chunk]).toEqual([v.id, age, 'ok']);
        }
      }
    }
  });
});

describe('pontuação', () => {
  it('acertos seguidos fazem combo; errar zera o combo', () => {
    let s = emptyScore;
    for (const right of [true, true, false, true]) s = scoreAnswer(s, right);
    expect(s).toMatchObject({ right: 3, answered: 4, streak: 1, best: 2, xp: 10 + 15 + 10 });
    expect(rankOf(s)).toBe('A');
    expect(rankOf(scoreAnswer(emptyScore, true))).toBe('S');
  });
});

describe('legendas coloridas', () => {
  it('as frases da legenda são as mesmas que a voz toca', () => {
    for (const v of aulas) {
      for (const beat of buildEpisode(v, 'teens').beats) {
        if (beat.kind !== 'scene') continue;
        expect([beat.scene.say, captionSentences(beat.scene.say).length]).toEqual([beat.scene.say, serverChunks(beat.scene.say).length]);
      }
    }
  });

  it('cada tipo de palavra ganha a sua cor', () => {
    const terms = boardTerms({ kind: 'code', lang: 'python', lines: ['notas = [7, 9]', 'for nota in notas:'] });
    expect(terms.has('notas')).toBe(true);
    expect(terms.has('for')).toBe(false); // "for" também é português
    expect(toneOf('notas,', terms)).toBe('code');
    expect(toneOf('1991.', terms)).toBe('number');
    expect(toneOf('Python', terms)).toBe('brand');
    expect(toneOf('SELECT', terms)).toBe('code');
    expect(toneOf('erro', terms)).toBe('alert');
    expect(toneOf('pronto:', terms)).toBe('good');
    expect(captionWords('Olha o print', terms).map((w) => w.tone)).toEqual(['plain', 'plain', 'plain']);
  });

  it('as palavras acendem conforme a fala anda', () => {
    expect(spokenWords('um dois três quatro', 4, { ms: 0, progress: 0 })).toBe(0);
    expect(spokenWords('um dois três quatro', 4, { ms: 0, progress: 0.5 })).toBe(3); // dizendo a terceira
    expect(spokenWords('um dois três quatro', 4, { ms: 0, progress: 1 })).toBe(4);
    // Sem a duração do áudio: estima pelo tempo (14 caracteres por segundo).
    expect(spokenWords('um dois três quatro', 4, { ms: 10_000, progress: null })).toBe(4);
  });
});
