/**
 * Projetos práticos guiados: mini-projetos reais para o aluno construir e colocar no
 * portfólio. Passo a passo, do básico ao avançado. Como todo o conteúdo da Kivo, são
 * gratuitos para todo mundo — plano nenhum bloqueia conteúdo (ver content/plans.ts).
 */
export type ProjectLevel = 'Básico' | 'Intermediário' | 'Avançado';

export type ProjectStep = { title: string; detail: string };

export type Project = {
  id: string;
  title: string;
  summary: string;
  level: ProjectLevel;
  /** Área (combina com as áreas de Explorar). */
  area: string;
  /** Tempo estimado, em minutos. */
  minutes: number;
  /** O que você pratica. */
  skills: string[];
  steps: ProjectStep[];
  /** Um desafio extra para quem quiser ir além. */
  challenge: string;
};

export const projects: Project[] = [
  {
    id: 'pagina-web',
    title: 'Sua primeira página web',
    summary: 'Monte uma página de apresentação sobre você, com título, foto e links.',
    level: 'Básico',
    area: 'Desenvolvimento',
    minutes: 40,
    skills: ['HTML', 'CSS', 'estrutura de páginas'],
    steps: [
      { title: 'Estrutura básica', detail: 'Crie um arquivo index.html com o esqueleto: cabeçalho, título e um parágrafo sobre você.' },
      { title: 'Conteúdo', detail: 'Adicione uma imagem, uma lista do que você estuda e links para seus perfis.' },
      { title: 'Estilo', detail: 'Com CSS, escolha cores, uma fonte e espaçamentos. Deixe com a sua cara.' },
      { title: 'Responsivo', detail: 'Garanta que fica bom no celular: use medidas relativas e teste em uma tela estreita.' },
      { title: 'Publique', detail: 'Suba em um serviço gratuito de páginas e compartilhe o link no seu portfólio.' },
    ],
    challenge: 'Adicione um modo escuro que liga e desliga com um botão.',
  },
  {
    id: 'jogo-forca',
    title: 'Jogo da forca',
    summary: 'Um clássico para treinar lógica: sortear a palavra, contar tentativas e revelar letras.',
    level: 'Básico',
    area: 'Desenvolvimento',
    minutes: 50,
    skills: ['lógica', 'laços', 'condições', 'listas'],
    steps: [
      { title: 'Palavra secreta', detail: 'Guarde uma lista de palavras e sorteie uma. Mostre um traço para cada letra.' },
      { title: 'Adivinhar letra', detail: 'Peça uma letra e verifique se está na palavra. Revele as posições certas.' },
      { title: 'Tentativas', detail: 'Conte os erros e encerre o jogo quando passar do limite (ex.: 6 erros).' },
      { title: 'Fim de jogo', detail: 'Mostre "ganhou" ao completar a palavra ou "perdeu" ao esgotar as tentativas.' },
      { title: 'Repetir', detail: 'Pergunte se a pessoa quer jogar de novo e reinicie o estado.' },
    ],
    challenge: 'Separe as palavras por tema (animais, tecnologia) e deixe escolher antes de começar.',
  },
  {
    id: 'lista-tarefas',
    title: 'Lista de tarefas',
    summary: 'A aplicação que todo dev faz: adicionar, concluir e remover tarefas, salvando tudo.',
    level: 'Intermediário',
    area: 'Desenvolvimento',
    minutes: 70,
    skills: ['estado', 'eventos', 'armazenamento local', 'listas'],
    steps: [
      { title: 'Campo e botão', detail: 'Um campo de texto e um botão "Adicionar" que coloca a tarefa numa lista na tela.' },
      { title: 'Concluir e remover', detail: 'Cada tarefa tem uma caixinha para marcar como feita e um botão para apagar.' },
      { title: 'Guardar', detail: 'Salve as tarefas no armazenamento local para não sumirem ao fechar.' },
      { title: 'Filtros', detail: 'Mostre "todas", "a fazer" ou "concluídas" com botões de filtro.' },
      { title: 'Caprichar', detail: 'Mostre quantas faltam e um estado bonito para a lista vazia.' },
    ],
    challenge: 'Permita reordenar as tarefas arrastando, e destaque as atrasadas.',
  },
  {
    id: 'medidor-senha',
    title: 'Medidor de força de senha',
    summary: 'Uma ferramenta de segurança que avalia senhas e dá dicas — sem nunca enviar a senha a lugar nenhum.',
    level: 'Intermediário',
    area: 'Cibersegurança',
    minutes: 60,
    skills: ['condições', 'texto', 'segurança', 'UX'],
    steps: [
      { title: 'Entrada', detail: 'Um campo onde a pessoa digita uma senha (com opção de ver/ocultar).' },
      { title: 'Critérios', detail: 'Verifique tamanho, letras maiúsculas e minúsculas, números e símbolos.' },
      { title: 'Nota', detail: 'Transforme os critérios numa barra de força: fraca, média, forte.' },
      { title: 'Dicas', detail: 'Mostre o que falta para melhorar, em linguagem simples.' },
      { title: 'Privacidade', detail: 'Deixe claro na tela que a senha fica só no aparelho e não é enviada.' },
    ],
    challenge: 'Avise se a senha é muito comum comparando com uma lista das piores senhas.',
  },
  {
    id: 'quiz-tech',
    title: 'Quiz de tecnologia',
    summary: 'Um quiz com perguntas, pontuação e resultado final — ótimo para fixar o que aprendeu.',
    level: 'Intermediário',
    area: 'Desenvolvimento',
    minutes: 80,
    skills: ['estruturas de dados', 'estado', 'lógica', 'interface'],
    steps: [
      { title: 'Banco de perguntas', detail: 'Guarde perguntas com alternativas e a resposta certa numa lista.' },
      { title: 'Uma por vez', detail: 'Mostre uma pergunta, registre a escolha e avance para a próxima.' },
      { title: 'Pontuação', detail: 'Some os acertos e mostre feedback a cada resposta.' },
      { title: 'Resultado', detail: 'No fim, exiba o placar e uma mensagem conforme o desempenho.' },
      { title: 'Variedade', detail: 'Embaralhe as perguntas e as alternativas a cada partida.' },
    ],
    challenge: 'Adicione um cronômetro por pergunta e um ranking local dos melhores resultados.',
  },
  {
    id: 'chatbot-regras',
    title: 'Assistente de respostas',
    summary: 'Um chatbot simples por regras que responde perguntas frequentes — a base de como assistentes funcionam.',
    level: 'Avançado',
    area: 'IA e dados',
    minutes: 90,
    skills: ['texto', 'condições', 'estruturas de dados', 'pensamento de IA'],
    steps: [
      { title: 'Intenções', detail: 'Liste perguntas comuns e as respostas, agrupadas por intenção (saudação, horário, ajuda).' },
      { title: 'Entender o texto', detail: 'Compare a mensagem com palavras-chave de cada intenção, ignorando maiúsculas e acentos.' },
      { title: 'Responder', detail: 'Escolha a intenção mais provável e responda; se nada bater, peça para reformular.' },
      { title: 'Conversa', detail: 'Mostre o histórico da conversa na tela, como um chat de verdade.' },
      { title: 'Limites', detail: 'Explique que ele responde por regras — e onde uma IA de verdade faria diferente.' },
    ],
    challenge: 'Dê memória ao assistente: que ele lembre o nome da pessoa durante a conversa.',
  },
];

export const projectLevels: ProjectLevel[] = ['Básico', 'Intermediário', 'Avançado'];

export const projectById = (id: string): Project | undefined => projects.find((p) => p.id === id);
