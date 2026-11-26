import type { BaseLevel } from './level';

/**
 * Caça ao Arquivo: pastas e arquivos de um computador. A pessoa navega com `cd`, olha com `ls`
 * e abre o arquivo pedido com `cat`. Pastas são caminhos ("fotos/praia"); "" é a pasta inicial.
 */
export type TerminalTask = {
  id: string;
  ask: string;
  folders: string[];
  files: { folder: string; name: string }[];
  target: string;
  hint: string;
  explanation: string;
};

export type TerminalLevel = BaseLevel & { tasks: TerminalTask[] };

export const parentOf = (folder: string) => (folder.includes('/') ? folder.slice(0, folder.lastIndexOf('/')) : '');
export const nameOf = (folder: string) => folder.slice(folder.lastIndexOf('/') + 1);
export const childrenOf = (task: Pick<TerminalTask, 'folders'>, folder: string) =>
  task.folders.filter((f) => f !== '' && parentOf(f) === folder);
export const filesIn = (task: Pick<TerminalTask, 'files'>, folder: string) => task.files.filter((f) => f.folder === folder);

/** Comandos do caminho mais curto até abrir o alvo: um `cd` por pasta e o `cat`. */
export function bestCommands(task: Pick<TerminalTask, 'files' | 'target'>): number {
  const file = task.files.find((f) => f.name === task.target);
  if (!file) return 0;
  return (file.folder === '' ? 0 : file.folder.split('/').length) + 1;
}

/** O que aparece no prompt: `~/fotos/praia $`. */
export const prompt = (folder: string) => `~${folder ? `/${folder}` : ''} $`;
