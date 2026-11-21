import { createContext, useContext } from 'react';

/**
 * Espaço que a barra inferior flutuante ocupa sobre o conteúdo (0 fora das abas e no desktop).
 * O `Screen` soma esse valor ao fim da rolagem para nada ficar escondido atrás da barra.
 */
export const TabBarInsetContext = createContext(0);

export const useTabBarInset = () => useContext(TabBarInsetContext);
