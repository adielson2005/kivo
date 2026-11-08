import { create } from 'zustand';

import type { BadgeGlyph, BadgeShape } from '@/domain/achievements';
import type { CategoryKey } from '@/theme/tokens';

export type Toast =
  | { id: string; kind: 'achievement'; title: string; body: string; shape: BadgeShape; glyph: BadgeGlyph; category: CategoryKey }
  | { id: string; kind: 'mission'; title: string; body: string }
  | { id: string; kind: 'level'; title: string; body: string }
  | { id: string; kind: 'info'; title: string; body?: string };

type DistributiveOmit<T, K extends keyof T> = T extends unknown ? Omit<T, K> : never;

type ToastState = {
  queue: Toast[];
  push: (toast: DistributiveOmit<Toast, 'id'>) => void;
  dismiss: (id: string) => void;
};

let seq = 0;

/** Fila de avisos discretos (não persistida). Um aviso por vez. */
export const useToasts = create<ToastState>()((set) => ({
  queue: [],
  push: (toast) => set((s) => ({ queue: [...s.queue, { ...toast, id: `t${++seq}` } as Toast] })),
  dismiss: (id) => set((s) => ({ queue: s.queue.filter((t) => t.id !== id) })),
}));
