/**
 * Foto do perfil: só PNG ou JPEG de até 2 MB, conferido no arquivo escolhido (antes de reduzir),
 * e na tela, tocar na foto abre a galeria.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import ProfileEditScreen from '@/app/profile-edit';
import { PHOTO_MAX_BYTES, photoFileError, photoType } from '@/domain/profileEdit';
import { useProfile } from '@/store/profile';
import { ThemeProvider } from '@/theme/ThemeProvider';

import { pickProfilePhoto } from '../photo';

const mockPicker = jest.fn();
const mockSaveAsync = jest.fn();

jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: (...args: unknown[]) => mockPicker(...args) }));

jest.mock('expo-image-manipulator', () => {
  const image = { width: 800, height: 600, saveAsync: (...args: unknown[]) => mockSaveAsync(...args) };
  const context = { crop: () => context, resize: () => context, renderAsync: async () => image };
  return { SaveFormat: { JPEG: 'jpeg' }, ImageManipulator: { manipulate: () => context } };
});

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true }),
  useLocalSearchParams: () => ({}),
}));

jest.mock('react-native-safe-area-context', () => {
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: ({ children }: { children: ReactNode }) => children,
    useSafeAreaInsets: () => inset,
  };
});

const picked = (asset: Record<string, unknown>) => ({
  canceled: false,
  assets: [{ uri: 'file:///foto', width: 800, height: 600, ...asset }],
});

beforeEach(() => {
  mockPicker.mockReset();
  mockSaveAsync.mockReset();
  mockSaveAsync.mockResolvedValue({ base64: '/9j/4AAQ' });
  useProfile.getState().reset();
});

describe('regra do arquivo (PNG ou JPEG, até 2 MB)', () => {
  it('aceita PNG e JPEG de até 2 MB', () => {
    expect(photoFileError({ mimeType: 'image/png', fileSize: PHOTO_MAX_BYTES })).toBeNull();
    expect(photoFileError({ mimeType: 'image/jpeg', fileSize: 1_000 })).toBeNull();
    expect(photoFileError({ mimeType: 'image/jpg', fileSize: 1_000 })).toBeNull();
    expect(photoFileError({ fileName: 'eu.JPEG', fileSize: 1_000 })).toBeNull();
  });

  it('recusa outros formatos', () => {
    for (const mimeType of ['image/webp', 'image/gif', 'image/heic', 'image/svg+xml']) {
      expect(photoFileError({ mimeType, fileSize: 1_000 })).toBe('Use uma foto em PNG ou JPEG.');
    }
    expect(photoFileError({ fileName: 'eu.webp' })).toBe('Use uma foto em PNG ou JPEG.');
    expect(photoFileError({ uri: 'data:image/gif;base64,R0lG' })).toBe('Use uma foto em PNG ou JPEG.');
  });

  it('recusa acima de 2 MB', () => {
    expect(photoFileError({ mimeType: 'image/png', fileSize: PHOTO_MAX_BYTES + 1 })).toBe('A foto passa de 2 MB. Escolha uma menor.');
  });

  it('descobre o tipo pelo que tiver', () => {
    expect(photoType({ mimeType: 'IMAGE/PNG' })).toBe('image/png');
    expect(photoType({ fileName: 'foto.jpg' })).toBe('image/jpeg');
    expect(photoType({ uri: 'data:image/png;base64,iVBO' })).toBe('image/png');
    expect(photoType({ uri: 'file:///foto' })).toBeNull();
  });
});

describe('pickProfilePhoto', () => {
  it('reduz e devolve a foto quando o arquivo serve', async () => {
    mockPicker.mockResolvedValue(picked({ mimeType: 'image/png', fileSize: 1_500_000 }));
    expect(await pickProfilePhoto()).toEqual({ ok: true, image: 'data:image/jpeg;base64,/9j/4AAQ' });
  });

  it('recusa WebP e fotos acima de 2 MB antes de reduzir', async () => {
    mockPicker.mockResolvedValue(picked({ mimeType: 'image/webp', fileSize: 1_000 }));
    expect(await pickProfilePhoto()).toEqual({ ok: false, canceled: false, message: 'Use uma foto em PNG ou JPEG.' });
    mockPicker.mockResolvedValue(picked({ mimeType: 'image/jpeg', fileSize: 3 * 1024 * 1024 }));
    expect(await pickProfilePhoto()).toEqual({ ok: false, canceled: false, message: 'A foto passa de 2 MB. Escolha uma menor.' });
    expect(mockSaveAsync).not.toHaveBeenCalled();
  });

  it('no navegador, usa o tamanho e o tipo do próprio arquivo', async () => {
    mockPicker.mockResolvedValue(picked({ uri: 'blob:x', file: { type: 'image/png', name: 'eu.png', size: 5 * 1024 * 1024 } }));
    expect(await pickProfilePhoto()).toEqual({ ok: false, canceled: false, message: 'A foto passa de 2 MB. Escolha uma menor.' });
  });

  it('cancelar não é erro', async () => {
    mockPicker.mockResolvedValue({ canceled: true, assets: null });
    expect(await pickProfilePhoto()).toEqual({ ok: false, canceled: true });
  });
});

describe('tela Editar perfil', () => {
  const wrap = () =>
    render(
      <ThemeProvider>
        <ProfileEditScreen />
      </ThemeProvider>,
    );

  it('tocar na foto abre a galeria e mostra a regra', async () => {
    mockPicker.mockResolvedValue(picked({ mimeType: 'image/jpeg', fileSize: 2.5 * 1024 * 1024 }));
    await wrap();
    expect(screen.getByTestId('profile-edit-photo-rule')).toHaveTextContent(/PNG ou JPEG, até 2 MB/);
    expect(screen.getByLabelText('Adicionar foto do perfil')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('profile-edit-avatar-button'));
    expect(await screen.findByText('A foto passa de 2 MB. Escolha uma menor.')).toBeTruthy();
    expect(mockPicker).toHaveBeenCalledTimes(1);
  });

  it('com uma foto que serve, ela vira a foto do perfil', async () => {
    mockPicker.mockResolvedValue(picked({ mimeType: 'image/png', fileSize: 800_000 }));
    await wrap();
    await fireEvent.press(screen.getByTestId('profile-edit-photo'));
    await waitFor(() => expect(useProfile.getState().avatar).toBe('data:image/jpeg;base64,/9j/4AAQ'));
    expect(await screen.findByLabelText('Trocar foto do perfil')).toBeTruthy();
    expect(screen.getByText('Trocar foto')).toBeTruthy();
  });

  it('crianças não têm foto (o mascote é a foto)', async () => {
    useProfile.getState().update({ ageGroup: 'kids' });
    await wrap();
    expect(screen.queryByTestId('profile-edit-avatar-button')).toBeNull();
    expect(screen.getByText('Em contas de crianças, o mascote é a foto do perfil.')).toBeTruthy();
  });
});
