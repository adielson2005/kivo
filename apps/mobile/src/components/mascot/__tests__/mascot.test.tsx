import { fireEvent, render, screen } from '@testing-library/react-native';

import { ThemeProvider } from '@/theme/ThemeProvider';

import { Mascot } from '../Mascot';
import { type MascotPose, mascotLayers, mascotSvg } from '../mascotSvg';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));

const poses: MascotPose[] = ['thumbsUp', 'celebrate', 'think', 'point', 'laptop', 'wave', 'cover'];

/** Conteúdo desenhado, sem o <svg> externo nem os <g> de agrupamento. */
const drawn = (xml: string) =>
  xml
    .replace(/<svg[^>]*>|<\/svg>/g, '')
    .replace(/<g>|<\/g>/g, '')
    .replace(/\s+/g, ' ')
    .replace(/>\s*</g, '><')
    .trim();

describe('mascote em camadas', () => {
  it.each(poses)('as camadas de "%s" reproduzem exatamente o desenho completo', (pose) => {
    const l = mascotLayers({ pose });
    const stacked = [l.shadow, ...l.back, l.body, l.head, l.eyes, l.props, ...l.front, l.extras].map(drawn).join('');
    expect(drawn(stacked)).toBe(drawn(mascotSvg({ pose })));
  });

  it('cada pose tem ao menos um braço na frente para gesticular', () => {
    for (const pose of poses) expect(mascotLayers({ pose }).front.length).toBeGreaterThanOrEqual(1);
  });

  it('os olhos são uma camada própria (para piscar) e mudam com a expressão', () => {
    expect(mascotLayers({ face: 'happy' }).eyes).not.toBe(mascotLayers({ face: 'curious' }).eyes);
    expect(mascotLayers({ face: 'happy' }).head).toBe(mascotLayers({ face: 'curious' }).head);
  });
});

describe('Mascot', () => {
  it('descreve a pose e reage ao toque', async () => {
    await render(
      <ThemeProvider>
        <Mascot pose="wave" />
      </ThemeProvider>,
    );
    expect(screen.getByLabelText('Mascote da Kivo Lab acenando')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('mascot'));
    expect(screen.getByTestId('mascot')).toBeTruthy();
  });

  it('pode ser só uma imagem (sem toque)', async () => {
    await render(
      <ThemeProvider>
        <Mascot pose="think" interactive={false} label="Mascote pensando" />
      </ThemeProvider>,
    );
    expect(screen.getByLabelText('Mascote pensando')).toBeTruthy();
  });
});
