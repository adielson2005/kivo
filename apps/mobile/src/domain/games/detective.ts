import type { BaseLevel } from './level';

export type DetectiveCase = {
  id: string;
  /** A pergunta do caso: qual linha do log responde? */
  ask: string;
  log: string[];
  /** Índice da linha que é a pista. */
  line: number;
  hint: string;
  explanation: string;
};

export type DetectiveLevel = BaseLevel & { cases: DetectiveCase[] };
