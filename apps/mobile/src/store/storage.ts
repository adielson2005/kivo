import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage, type PersistStorage, type StorageValue } from 'zustand/middleware';

/**
 * Armazenamento local (AsyncStorage → localStorage na web) das preferências, do perfil,
 * do progresso e da fila de sincronização. Nunca guarda tokens: o de renovação fica no
 * Expo SecureStore (services/tokens).
 */
const base = createJSONStorage(() => AsyncStorage)!;

/** Gravações seguradas durante `holdWrites` (só a última de cada store importa). */
let held: Map<string, StorageValue<unknown>> | null = null;

export const persistStorage: PersistStorage<unknown> = {
  getItem: (name) => base.getItem(name),
  setItem: (name, value) => {
    if (held) {
      held.set(name, value);
      return;
    }
    return base.setItem(name, value);
  },
  removeItem: (name) => base.removeItem(name),
};

/**
 * Junta as gravações enquanto `work` roda e grava uma vez no fim — restaurar centenas de
 * eventos não vira centenas de gravações do progresso inteiro.
 */
export async function holdWrites<T>(work: () => T | Promise<T>): Promise<T> {
  held = new Map();
  try {
    return await work();
  } finally {
    const pending = held;
    held = null;
    await Promise.all([...pending].map(([name, value]) => base.setItem(name, value)));
  }
}

export const STORAGE_VERSION = 1;
