import type { BaseLevel } from './level';

export const PHISHING_CHANNELS = ['email', 'sms', 'chat'] as const;
export type PhishingChannel = (typeof PHISHING_CHANNELS)[number];

/** Golpe ou Não?: uma mensagem; a pessoa decide se é golpe e vê as pistas. */
export type PhishingMessage = {
  id: string;
  channel: PhishingChannel;
  from: string;
  subject?: string;
  body: string;
  link?: string;
  scam: boolean;
  /** O que denuncia o golpe (ou mostra que é seguro). */
  clues: string[];
  hint: string;
  explanation: string;
};

export type PhishingLevel = BaseLevel & { messages: PhishingMessage[] };
