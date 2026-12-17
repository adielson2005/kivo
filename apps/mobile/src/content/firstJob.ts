/**
 * Trilha "Primeiro Emprego em Tech": um caminho gratuito do zero ao primeiro trampo,
 * com foco na realidade brasileira (estágio, júnior, programas de inclusão). É um guia
 * prático em etapas — não uma trilha do roadmap — e marca o que a pessoa já fez.
 *
 * Só links internos (nada sai do app). Conteúdo honesto: ninguém promete emprego; o
 * objetivo é deixar a pessoa pronta e confiante para se candidatar.
 */
import type { Href } from 'expo-router';

export type FirstJobItem = {
  id: string;
  title: string;
  detail: string;
  /** Link interno opcional para uma ferramenta do app. */
  href?: Href;
  hrefLabel?: string;
};

export type FirstJobStep = {
  id: string;
  title: string;
  summary: string;
  items: FirstJobItem[];
};

export const firstJobSteps: FirstJobStep[] = [
  {
    id: 'base',
    title: '1. Base que todo mundo precisa',
    summary: 'Lógica e fundamentos vêm antes de qualquer linguagem. É aqui que a confiança nasce.',
    items: [
      {
        id: 'base-trilha',
        title: 'Faça os Fundamentos no seu ritmo',
        detail: 'Algoritmos, variáveis, condições e repetições. Com o Mentor Kivo você vê a meta da semana e o próximo passo.',
        href: '/mentor',
        hrefLabel: 'Abrir o Mentor',
      },
      {
        id: 'base-flashcards',
        title: 'Fixe o vocabulário com flashcards',
        detail: 'Saber explicar os termos em uma entrevista conta muito. Revise poucos minutos por dia.',
        href: '/flashcards',
        hrefLabel: 'Revisar agora',
      },
    ],
  },
  {
    id: 'pratica',
    title: '2. Mão na massa',
    summary: 'Recrutador quer ver você resolvendo problemas, não só assistindo aula.',
    items: [
      {
        id: 'pratica-jogos',
        title: 'Pratique com os mini-jogos',
        detail: 'Bugs, lógica, banco de dados, redes, segurança. Cada fase é um probleminha real resolvido por você.',
        href: '/games',
        hrefLabel: 'Ver os jogos',
      },
      {
        id: 'pratica-area',
        title: 'Escolha uma área para focar',
        detail: 'Desenvolvimento, dados, segurança, infra ou produto/design. Dá para explorar as profissões e ver o que combina com você.',
      },
    ],
  },
  {
    id: 'portfolio',
    title: '3. Monte seu portfólio',
    summary: 'Mesmo sem experiência, você já tem o que mostrar: o que aprendeu e construiu aqui.',
    items: [
      {
        id: 'portfolio-kivo',
        title: 'Gere seu Portfólio Kivo',
        detail: 'Uma credencial com seu nível, provas e jogos concluídos — pronta para compartilhar com recrutador ou família.',
        href: '/portfolio',
        hrefLabel: 'Abrir meu portfólio',
      },
      {
        id: 'portfolio-projetos',
        title: 'Junte 2 ou 3 projetinhos seus',
        detail: 'Um site simples, um joguinho, uma automação do dia a dia. Projeto pequeno e terminado vale mais que grande e parado.',
      },
    ],
  },
  {
    id: 'candidatura',
    title: '4. Currículo e presença',
    summary: 'Um currículo honesto de uma página e um perfil organizado já te colocam à frente.',
    items: [
      {
        id: 'cv-uma-pagina',
        title: 'Currículo de uma página',
        detail: 'Nome, contato, uma linha sobre você, o que estuda na Kivo, seus projetos e habilidades. Sem enrolação.',
      },
      {
        id: 'cv-perfil',
        title: 'Organize um perfil profissional',
        detail: 'Foto simples, título do que você busca (ex.: "Pessoa desenvolvedora júnior") e os mesmos projetos do portfólio.',
      },
      {
        id: 'cv-honesto',
        title: 'Seja honesto sobre o nível',
        detail: 'Diga que está começando e mostre vontade de aprender. Empresa boa valoriza isso num início de carreira.',
      },
    ],
  },
  {
    id: 'vagas',
    title: '5. Onde procurar',
    summary: 'Comece por quem contrata iniciante — e mire programas feitos para abrir portas.',
    items: [
      {
        id: 'vagas-junior',
        title: 'Busque estágio, trainee e júnior',
        detail: 'Filtre por "júnior", "estágio" ou "primeiro emprego". No começo, candidate-se a muitas: faz parte.',
      },
      {
        id: 'vagas-inclusao',
        title: 'Procure programas de inclusão',
        detail: 'Há formações e vagas voltadas a quem vem de comunidades e grupos sub-representados. Elas existem para dar o primeiro empurrão — use.',
      },
      {
        id: 'vagas-remoto',
        title: 'Considere remoto e presencial',
        detail: 'Remoto abre vagas de outras cidades; presencial pode render mentoria de perto. Veja o que cabe na sua rotina e internet.',
      },
    ],
  },
  {
    id: 'entrevista',
    title: '6. Prepare a entrevista',
    summary: 'Metade é saber; a outra metade é saber contar o que você sabe.',
    items: [
      {
        id: 'entrevista-projetos',
        title: 'Saiba contar seus projetos',
        detail: 'Para cada projeto: que problema resolvia, o que você usou e o que aprendeu. Treine falar em voz alta.',
      },
      {
        id: 'entrevista-perguntas',
        title: 'Ensaie perguntas comuns',
        detail: '"Fale sobre você", "por que tech?", "como aprende algo novo?". Respostas curtas e verdadeiras ganham.',
      },
      {
        id: 'entrevista-duvidas',
        title: 'Leve perguntas para fazer',
        detail: 'Pergunte sobre o time, como é o dia a dia e como ajudam quem está começando. Mostra interesse de verdade.',
      },
    ],
  },
  {
    id: 'primeiros-dias',
    title: '7. Os primeiros 90 dias',
    summary: 'Conseguir a vaga é o começo. Aqui você vira profissional.',
    items: [
      {
        id: 'dias-feedback',
        title: 'Peça feedback cedo e sempre',
        detail: 'Pergunte o que pode melhorar. Errar e corrigir rápido é o que se espera de quem está começando.',
      },
      {
        id: 'dias-continuar',
        title: 'Continue estudando na Kivo',
        detail: 'Mantenha a sequência e vá para trilhas mais avançadas. Quem não para de aprender cresce mais rápido.',
        href: '/mentor',
        hrefLabel: 'Ver meu plano',
      },
    ],
  },
];

export const firstJobItemCount = firstJobSteps.reduce((n, s) => n + s.items.length, 0);

export const firstJobItemIds = firstJobSteps.flatMap((s) => s.items.map((i) => i.id));
