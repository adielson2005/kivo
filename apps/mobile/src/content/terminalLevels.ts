import type { TerminalLevel } from '@/domain/games/terminal';

/** Caça ao Arquivo: pastas como caminhos ("fotos/praia"); "" é a pasta inicial. */
export const terminalLevels: TerminalLevel[] = [
  {
    id: 'pastas',
    title: 'Entrar e sair de pastas',
    xp: 20,
    concept: 'Terminal e pastas',
    conceptId: 'terminal',
    story: 'Programadores mexem no computador digitando comandos. ls mostra o que tem na pasta, cd entra numa pasta, cd .. volta uma, e cat abre um arquivo. Ache o arquivo pedido.',
    success: 'ls, cd e cat: com esses três você anda por qualquer computador, inclusive servidores sem tela nenhuma.',
    tasks: [
      {
        id: 'notas',
        ask: 'Abra o arquivo notas.txt.',
        folders: ['escola', 'fotos'],
        files: [
          { folder: 'escola', name: 'notas.txt' },
          { folder: 'fotos', name: 'praia.jpg' },
          { folder: '', name: 'leia-me.txt' },
        ],
        target: 'notas.txt',
        hint: 'Notas combinam com qual pasta?',
        explanation: 'cd escola entra na pasta, e cat notas.txt abre o arquivo.',
      },
      {
        id: 'fundo',
        ask: 'Abra o arquivo festa.jpg.',
        folders: ['fotos', 'fotos/2024', 'fotos/2025', 'musicas'],
        files: [
          { folder: 'fotos/2024', name: 'viagem.jpg' },
          { folder: 'fotos/2025', name: 'festa.jpg' },
          { folder: 'musicas', name: 'rock.mp3' },
        ],
        target: 'festa.jpg',
        hint: 'Use ls dentro de cada pasta de fotos para ver o que tem.',
        explanation: 'cd fotos, cd 2025 e cat festa.jpg. Pastas podem ficar dentro de pastas.',
      },
      {
        id: 'voltar',
        ask: 'Abra o arquivo jogo.py.',
        folders: ['trabalhos', 'trabalhos/historia', 'codigo'],
        files: [
          { folder: 'trabalhos/historia', name: 'egito.docx' },
          { folder: 'codigo', name: 'jogo.py' },
        ],
        target: 'jogo.py',
        hint: 'Arquivo .py é código Python.',
        explanation: 'Ele está em codigo. Se você entrou na pasta errada, cd .. volta uma pasta.',
      },
    ],
  },
  {
    id: 'projeto',
    title: 'Dentro de um projeto',
    xp: 25,
    concept: 'Terminal e pastas',
    conceptId: 'terminal',
    story: 'Projetos de software têm muitas pastas. Use ls para olhar antes de entrar e ache o arquivo sem se perder.',
    success: 'Todo projeto tem um jeito de organizar pastas. Quem sabe navegar no terminal encontra qualquer coisa rápido.',
    tasks: [
      {
        id: 'readme',
        ask: 'Abra o README.md do projeto.',
        folders: ['projeto', 'projeto/src', 'projeto/testes'],
        files: [
          { folder: 'projeto', name: 'README.md' },
          { folder: 'projeto/src', name: 'app.js' },
          { folder: 'projeto/testes', name: 'app.test.js' },
        ],
        target: 'README.md',
        hint: 'O README costuma ficar na pasta principal do projeto.',
        explanation: 'O README fica na raiz do projeto: é a primeira coisa que alguém lê.',
      },
      {
        id: 'estilo',
        ask: 'Abra o arquivo estilo.css.',
        folders: ['site', 'site/paginas', 'site/assets', 'site/assets/css', 'site/assets/img'],
        files: [
          { folder: 'site/paginas', name: 'index.html' },
          { folder: 'site/assets/css', name: 'estilo.css' },
          { folder: 'site/assets/img', name: 'logo.png' },
        ],
        target: 'estilo.css',
        hint: 'Arquivos de aparência costumam ficar em assets.',
        explanation: 'cd site, cd assets, cd css e cat estilo.css. Três pastas de profundidade.',
      },
      {
        id: 'config',
        ask: 'Abra o arquivo config.json.',
        folders: ['api', 'api/rotas', 'api/config', 'app'],
        files: [
          { folder: 'api/rotas', name: 'usuarios.py' },
          { folder: 'api/config', name: 'config.json' },
          { folder: 'app', name: 'tela.tsx' },
        ],
        target: 'config.json',
        hint: 'O nome da pasta é bem parecido com o do arquivo.',
        explanation: 'cd api, cd config e cat config.json. Nomes de pasta claros poupam tempo de todo mundo.',
      },
    ],
  },
];
