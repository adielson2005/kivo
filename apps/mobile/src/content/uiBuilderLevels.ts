import type { UiLevel } from '@/domain/games/uiBuilder';

/** Construtor de Interfaces: monte a tela peça por peça, de cima para baixo. */
export const uiBuilderLevels: UiLevel[] = [
  {
    id: 'pecas',
    title: 'Peças de uma tela',
    xp: 20,
    concept: 'Componentes',
    conceptId: 'interfaces',
    story:
      'Toda tela de app é feita de peças: título, imagem, texto, botão. Olhe o rascunho e monte a tela, de cima para baixo, tocando nas peças da caixa.',
    success: 'Quem desenha telas pensa assim: em peças empilhadas. Cada uma vira uma etiqueta HTML, como <h1> para o título e <button> para o botão.',
    screens: [
      {
        id: 'perfil',
        brief: 'Tela de perfil: a foto, o nome da pessoa, uma frase sobre ela e o botão Seguir.',
        target: ['image', 'title', 'text', 'button'],
        extra: [],
        hint: 'De cima para baixo: imagem, título, texto e botão.',
        explanation: 'Foto (<img>), nome (<h1>), frase (<p>) e botão (<button>): a ordem do código é a ordem da tela.',
      },
      {
        id: 'login',
        brief: 'Tela de entrar: o título, o campo de e-mail, o campo de senha e o botão Entrar.',
        target: ['title', 'input', 'input', 'button'],
        extra: ['image'],
        hint: 'São dois campos seguidos, um para o e-mail e outro para a senha.',
        explanation: 'Cada campo de digitar é um <input>. Aqui a imagem sobrou: nem toda peça da caixa entra na tela.',
      },
    ],
  },
  {
    id: 'site',
    title: 'A página de um site',
    xp: 25,
    concept: 'Estrutura do HTML',
    conceptId: 'interfaces',
    story:
      'Sites têm uma estrutura que se repete: cabeçalho no topo, menu, o conteúdo no meio e o rodapé no fim. Monte as páginas seguindo o rascunho.',
    success: 'Cabeçalho, menu, conteúdo e rodapé: com <header>, <nav> e <footer> o navegador e os leitores de tela entendem cada parte da página.',
    screens: [
      {
        id: 'blog',
        brief: 'Página de um blog: cabeçalho, menu, o título do post, o texto e o rodapé.',
        target: ['header', 'nav', 'title', 'text', 'footer'],
        extra: ['button'],
        hint: 'O cabeçalho vem primeiro e o rodapé sempre fecha a página.',
        explanation: 'O <header> abre, o <nav> leva às outras páginas, o post fica no meio e o <footer> fecha.',
      },
      {
        id: 'loja',
        brief: 'Página de um produto: cabeçalho, a foto do produto, o nome, a descrição, o botão Comprar e o rodapé.',
        target: ['header', 'image', 'title', 'text', 'button', 'footer'],
        extra: ['list'],
        hint: 'Depois do cabeçalho vem a foto; o botão fica logo antes do rodapé.',
        explanation: 'Foto primeiro chama a atenção; o botão de comprar vem depois de explicar o produto. Ordem também é design.',
      },
    ],
  },
  {
    id: 'pedido',
    title: 'Do pedido à tela',
    xp: 30,
    concept: 'Do pedido ao layout',
    conceptId: 'interfaces',
    story:
      'Agora não tem rascunho: só o pedido do cliente, escrito. Leia com atenção e monte a tela na ordem em que ele descreveu.',
    success: 'Transformar um pedido em palavras numa tela organizada é o trabalho de quem faz UX e front-end. Você acabou de fazer três.',
    screens: [
      {
        id: 'receitas',
        brief: 'Um app de receitas: cabeçalho no topo, a foto do prato, o nome da receita, a lista de ingredientes e o botão Começar.',
        target: ['header', 'image', 'title', 'list', 'button'],
        extra: ['input'],
        sketch: false,
        hint: 'Siga o pedido palavra por palavra: cabeçalho, foto, nome, lista e botão.',
        explanation: 'Ingredientes são uma lista (<ul>), um item embaixo do outro. O campo de digitar não foi pedido.',
      },
      {
        id: 'contato',
        brief: 'Página de contato: um título, um texto curto, o campo do nome, o campo da mensagem, o botão Enviar e, no fim, o rodapé.',
        target: ['title', 'text', 'input', 'input', 'button', 'footer'],
        extra: ['link'],
        sketch: false,
        hint: 'São dois campos: um para o nome e outro para a mensagem.',
        explanation: 'Título e texto explicam, os dois <input> recebem o que a pessoa digita e o <button> envia.',
      },
      {
        id: 'busca',
        brief: 'Tela de busca: o menu no topo, o campo de busca, a lista de resultados e, embaixo, um link Ver mais.',
        target: ['nav', 'input', 'list', 'link'],
        extra: ['image', 'title'],
        sketch: false,
        hint: 'Começa pelo menu e termina no link.',
        explanation: 'Um link (<a>) leva a outra página; um botão faz uma ação. "Ver mais" abre mais resultados, então é link.',
      },
    ],
  },
];
