import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { buildCatalog } from '@/content/catalog';
import { applyCatalog, type CatalogItem } from '@/content/live';
import type { ContentKind } from '@/content/schema';
import { usePreferences } from '@/store/preferences';
import { useProfile } from '@/store/profile';
import { useProgress } from '@/store/progress';
import { ThemeProvider } from '@/theme/ThemeProvider';

import LearnScreen from '@/app/(tabs)/learn';
import DictionaryScreen from '@/app/dictionary/index';
import LessonScreen from '@/app/lesson/[id]';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true };
let mockParams: Record<string, string> = {};

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));

jest.mock('react-native-safe-area-context', () => {
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: ({ children }: { children: ReactNode }) => children,
    useSafeAreaInsets: () => inset,
  };
});

const installed = buildCatalog();
const wrap = (ui: ReactNode) => render(<ThemeProvider>{ui}</ThemeProvider>);

/** Um item do app, como o servidor mandaria depois de editado (ou criado, com outro id) no painel. */
function published(kind: ContentKind, from: string, changes: Record<string, unknown>, ref = from): CatalogItem {
  const item = installed.find((i) => i.kind === kind && i.ref === from)!;
  const { id: _id, ...data } = JSON.parse(JSON.stringify(item.data)) as Record<string, unknown>;
  return { kind, ref, data: { ...data, ...changes } };
}

beforeEach(() => {
  useProgress.getState().reset();
  useProfile.getState().reset();
  usePreferences.setState({ readingScale: 1, easyReading: false });
  jest.clearAllMocks();
});

afterEach(() => applyCatalog(null));

describe('o que é publicado no painel aparece nas telas', () => {
  it('dicionário: termo editado, termo novo e termo retirado', async () => {
    applyCatalog({
      items: [
        published('term', 'variavel', { name: 'Variável (revisada)' }),
        published('term', 'api', { name: 'Webhook' }, 'webhook'),
      ],
      withdrawn: [{ kind: 'term', ref: 'bug' }],
    });
    await wrap(<DictionaryScreen />);

    expect(screen.getByText('Variável (revisada)')).toBeTruthy();
    expect(screen.getByTestId('term-webhook')).toBeTruthy();
    expect(screen.queryByTestId('term-bug')).toBeNull();
    expect(screen.getByTestId('term-algoritmo')).toBeTruthy();
  });

  it('dicionário aberto: a lista acompanha quando o catálogo chega', async () => {
    await wrap(<DictionaryScreen />);
    expect(screen.queryByTestId('term-webhook')).toBeNull();

    await act(async () =>
      applyCatalog({ items: [published('term', 'api', { name: 'Webhook' }, 'webhook')], withdrawn: [] }),
    );
    expect(screen.getByTestId('term-webhook')).toBeTruthy();
  });

  it('aprender: prova nova entra em Provas; aula nova, sem lugar na trilha, ganha uma lista própria', async () => {
    await wrap(<LearnScreen />);
    // Só com o conteúdo do app, todas as aulas estão na trilha: a lista extra nem aparece.
    expect(screen.queryByText('Mais para aprender')).toBeNull();

    await act(async () =>
      applyCatalog({
        items: [
          published('lesson', 'variaveis', { title: 'Recursão na prática' }, 'recursao'),
          published('assessment', 'prova-variaveis', { title: 'Prova: Recursão' }, 'prova-recursao'),
        ],
        withdrawn: [{ kind: 'assessment', ref: 'prova-condicoes' }],
      }),
    );
    expect(screen.getByText('Mais para aprender')).toBeTruthy();
    expect(screen.getByText('Recursão na prática')).toBeTruthy();
    expect(screen.getByTestId('prova-prova-recursao')).toBeTruthy();
    expect(screen.queryByTestId('prova-prova-condicoes')).toBeNull();

    await fireEvent.press(screen.getByTestId('aula-recursao'));
    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/lesson/[id]', params: { id: 'recursao' } });
  });

  it('aula nova abre e funciona como as que vêm com o app', async () => {
    applyCatalog({ items: [published('lesson', 'algoritmos', { title: 'Recursão na prática' }, 'recursao')], withdrawn: [] });
    mockParams = { id: 'recursao' };
    await wrap(<LessonScreen />);
    expect(screen.getByTestId('lesson-mascot-intro')).toBeTruthy();
  });

  it('aula em andamento não muda no meio, mesmo que o catálogo mude', async () => {
    mockParams = { id: 'algoritmos' };
    await wrap(<LessonScreen />);
    expect(screen.getByTestId('lesson-mascot-intro')).toBeTruthy();

    // No painel, a aula foi retirada enquanto a pessoa estudava.
    await act(async () => applyCatalog({ items: [], withdrawn: [{ kind: 'lesson', ref: 'algoritmos' }] }));
    expect(screen.getByTestId('lesson-mascot-intro')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('lesson-continue'));
    expect(screen.getByTestId('lesson-guide')).toBeTruthy();
  });

  it('aula retirada: quem tenta abrir vê o aviso, não um erro', async () => {
    applyCatalog({ items: [], withdrawn: [{ kind: 'lesson', ref: 'algoritmos' }] });
    mockParams = { id: 'algoritmos' };
    await wrap(<LessonScreen />);
    expect(screen.getByText(/Não encontrei esta aula/)).toBeTruthy();
  });
});
