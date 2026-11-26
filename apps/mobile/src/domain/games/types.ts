import type { BaseLevel } from './level';

export const VALUE_TYPES = ['int', 'float', 'str', 'bool', 'list'] as const;
export type ValueType = (typeof VALUE_TYPES)[number];

export const TYPE_LABEL: Record<ValueType, string> = {
  int: 'Número inteiro',
  float: 'Número com vírgula',
  str: 'Texto',
  bool: 'Verdadeiro ou falso',
  list: 'Lista',
};

/** Que Tipo É?: valores escritos em Python; a pessoa diz o tipo de cada um. */
export type TypeRound = {
  id: string;
  values: { text: string; type: ValueType }[];
  hint: string;
  explanation: string;
};

export type TypesLevel = BaseLevel & { rounds: TypeRound[] };
