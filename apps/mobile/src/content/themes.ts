/**
 * Temas: as aulas de cada matéria organizadas pelo que precisa ser aprendido, na ordem em que
 * uma coisa apoia a próxima. Cada tema diz o objetivo ("no fim, você sabe…").
 *
 * As matérias também ficam em áreas, com a ordem sugerida: primeiro montar páginas (HTML e
 * CSS), depois programar (JavaScript, TypeScript, Python) e por fim os dados (SQL). Nada fica
 * trancado: a ordem é uma sugestão, e qualquer aula pode ser vista a qualquer hora.
 */
import type { Course } from './courses';

export type Theme = {
  id: string;
  subject: Course['id'];
  title: string;
  /** No fim do tema, você sabe… */
  goal: string;
  /** As aulas (ids das videoaulas), em ordem. */
  lessons: string[];
};

export const themes: Theme[] = [
  // Python
  { id: 'python-base', subject: 'python', title: 'Primeiros passos', goal: 'Escrever um programa que pergunta, guarda e decide.', lessons: ['python-aula'] },
  { id: 'python-dados', subject: 'python', title: 'Guardar muitos dados', goal: 'Usar listas e dicionários, e percorrer tudo com o for.', lessons: ['python-listas', 'python-dicionarios'] },
  { id: 'python-organizar', subject: 'python', title: 'Organizar e corrigir', goal: 'Criar funções e tratar erros sem o programa quebrar.', lessons: ['python-funcoes', 'python-erros'] },
  // JavaScript
  { id: 'javascript-base', subject: 'javascript', title: 'Primeiros passos', goal: 'Guardar valores com const e let e mostrar mensagens.', lessons: ['javascript-aula'] },
  { id: 'javascript-dados', subject: 'javascript', title: 'Decidir e guardar', goal: 'Tomar decisões com if e guardar dados em arrays e objetos.', lessons: ['javascript-decisoes', 'javascript-objetos'] },
  { id: 'javascript-interacao', subject: 'javascript', title: 'Páginas que reagem', goal: 'Responder a cliques e buscar dados sem travar a tela.', lessons: ['javascript-cliques', 'javascript-esperar'] },
  // TypeScript
  { id: 'typescript-base', subject: 'typescript', title: 'Primeiros passos', goal: 'Entender o que os tipos fazem e por que pegam erros cedo.', lessons: ['typescript-aula'] },
  { id: 'typescript-formatos', subject: 'typescript', title: 'O formato dos dados', goal: 'Descrever objetos, listas e escolhas com tipos.', lessons: ['typescript-objetos', 'typescript-uniao'] },
  { id: 'typescript-seguro', subject: 'typescript', title: 'Código à prova de sustos', goal: 'Tipar funções e lidar com valores que podem faltar.', lessons: ['typescript-funcoes', 'typescript-null'] },
  // HTML
  { id: 'html-base', subject: 'html', title: 'Primeiros passos', goal: 'Montar uma página com título, texto, link e imagem.', lessons: ['html-aula'] },
  { id: 'html-organizar', subject: 'html', title: 'Organizar o conteúdo', goal: 'Usar as etiquetas certas para partes, listas e tabelas.', lessons: ['html-estrutura', 'html-tabelas'] },
  { id: 'html-interacao', subject: 'html', title: 'Formulários e mídia', goal: 'Criar cadastros e pôr vídeo e áudio com legendas.', lessons: ['html-formularios', 'html-midia'] },
  // CSS
  { id: 'css-base', subject: 'css', title: 'Primeiros passos', goal: 'Escrever regras de cor, tamanho e espaço.', lessons: ['css-aula'] },
  { id: 'css-layout', subject: 'css', title: 'Montar o layout', goal: 'Entender as caixas e arrumar a página com grid.', lessons: ['css-caixas', 'css-grid'] },
  { id: 'css-experiencia', subject: 'css', title: 'Em toda tela, com movimento', goal: 'Deixar o site bom no celular e com animações suaves.', lessons: ['css-responsivo', 'css-movimento'] },
  // SQL
  { id: 'sql-base', subject: 'sql', title: 'Primeiros passos', goal: 'Buscar e filtrar dados com SELECT, FROM e WHERE.', lessons: ['sql-aula'] },
  { id: 'sql-consultas', subject: 'sql', title: 'Respostas melhores', goal: 'Ordenar, limitar, contar e tirar médias.', lessons: ['sql-ordenar', 'sql-contar'] },
  { id: 'sql-varias', subject: 'sql', title: 'Várias tabelas e mudanças', goal: 'Juntar tabelas e mudar dados com segurança.', lessons: ['sql-juntar', 'sql-mudar'] },
];

export const themesOf = (subject: string) => themes.filter((t) => t.subject === subject);

/** O tema de uma aula (curiosidades não têm tema). */
export const themeOfLesson = (videoId: string) => themes.find((t) => t.lessons.includes(videoId));

/** As aulas da matéria na ordem dos temas. */
export const lessonOrder = (subject: string) => themesOf(subject).flatMap((t) => t.lessons);

export type Area = { id: string; title: string; blurb: string; subjects: Course['id'][] };

/** As matérias por área, na ordem sugerida de estudo. */
export const areas: Area[] = [
  { id: 'paginas', title: 'Criar páginas', blurb: 'Comece por aqui: a estrutura e o visual de qualquer site.', subjects: ['html', 'css'] },
  { id: 'programar', title: 'Programar', blurb: 'Dar vida às páginas e escrever programas de verdade.', subjects: ['javascript', 'typescript', 'python'] },
  { id: 'dados', title: 'Dados', blurb: 'Guardar, buscar e resumir informações.', subjects: ['sql'] },
];
