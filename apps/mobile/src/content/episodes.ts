/**
 * Episódios: cada videoaula (as do tipo "aula") vira um episódio de 3 a 5 minutos, montado em
 * capítulos (domain/episode.ts). A aula curta de sempre é o capítulo "A ideia"; este arquivo
 * guarda o que vem em volta dela:
 *
 * - `hook`: a pergunta que abre o episódio e prende a atenção (vem depois da saudação da idade);
 * - `practice`: o capítulo "Mão na massa", um exemplo completo, passo a passo;
 * - `mistake`: o erro que quase todo mundo comete;
 * - `real`: onde isso aparece de verdade (o porquê de aprender);
 * - `tip`: a dica de quem trabalha com isso (entra no jeito adulto).
 *
 * As falas seguem as regras das videoaulas: frases curtas, uma ideia por frase, sem símbolos de
 * código no meio. Todas entram na lista de áudios gerados de antemão (content/speechTexts.ts).
 */
import { codeEpisodes } from './episodesCode';
import { webEpisodes } from './episodesWeb';
import type { EpisodePlan } from './episodeKit';

export type { EpisodePlan };

export const episodePlans: Record<string, EpisodePlan> = { ...codeEpisodes, ...webEpisodes };

export const planOf = (videoId: string): EpisodePlan | undefined => episodePlans[videoId];
