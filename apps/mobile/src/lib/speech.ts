import * as Speech from 'expo-speech';
import { useEffect, useRef, useState } from 'react';

/**
 * Leitura em voz alta (pt-BR) com o leitor do próprio aparelho/navegador.
 * Ajuda quem tem dislexia, baixa visão, cansa lendo ou aprende melhor ouvindo.
 * Funciona no Expo Go (Android/iOS) e na web; sem rede e sem custo.
 */
const OPTIONS = { language: 'pt-BR', rate: 0.92 } as const;

/**
 * Um botão "Ouvir" por trecho: alterna entre falar e parar.
 * Ao sair da tela (ou trocar de etapa), para a leitura que este trecho começou.
 */
export function useSpeech() {
  const [speaking, setSpeaking] = useState(false);
  const mine = useRef(false);

  useEffect(
    () => () => {
      if (mine.current) void Speech.stop();
    },
    [],
  );

  const done = () => {
    mine.current = false;
    setSpeaking(false);
  };

  const toggle = (text: string) => {
    if (speaking) {
      void Speech.stop();
      done();
      return;
    }
    // Fala só um trecho por vez: interrompe qualquer outro que esteja tocando.
    void Speech.stop();
    mine.current = true;
    setSpeaking(true);
    Speech.speak(text, { ...OPTIONS, onDone: done, onStopped: done, onError: done });
  };

  return { speaking, toggle };
}
