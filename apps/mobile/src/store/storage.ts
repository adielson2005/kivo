import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage } from 'zustand/middleware';

/**
 * Armazenamento local do protótipo (AsyncStorage → localStorage na web).
 * Guarda apenas preferências e progresso de demonstração — nunca tokens.
 * Tokens usarão Expo SecureStore quando a autenticação chegar (Fase 5).
 */
export const persistStorage = createJSONStorage(() => AsyncStorage);

export const STORAGE_VERSION = 1;
