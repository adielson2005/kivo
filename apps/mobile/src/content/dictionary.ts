export type TermCategory =
  | 'Programação'
  | 'Hardware'
  | 'Redes'
  | 'Inteligência artificial'
  | 'Segurança'
  | 'Cloud'
  | 'Banco de dados'
  | 'UX/UI'
  | 'Infraestrutura';

export type Term = {
  id: string;
  name: string;
  category: TermCategory;
  /** Explicação para quem nunca ouviu falar. */
  simple: string;
  /** Explicação técnica, para aprofundar. */
  technical: string;
  example: string;
  professions: string[];
  related: string[];
  translations: { en: string; es: string; fr: string; zh: { hanzi: string; pinyin: string } };
  /** Pronúncia aproximada, para termos usados em inglês no Brasil. */
  pronunciation?: string;
};

export const termCategories: TermCategory[] = [
  'Programação',
  'Hardware',
  'Redes',
  'Inteligência artificial',
  'Segurança',
  'Cloud',
  'Banco de dados',
  'UX/UI',
  'Infraestrutura',
];

export const terms: Term[] = [
  {
    id: 'algoritmo',
    name: 'Algoritmo',
    category: 'Programação',
    simple: 'Uma lista de passos, em ordem, para resolver um problema — como uma receita.',
    technical:
      'Sequência finita e bem definida de instruções que transforma uma entrada em um resultado. Pode ser descrita em linguagem natural, fluxograma, pseudocódigo ou código.',
    example: 'Preparar café: pegar a xícara, ferver a água, passar o café, servir.',
    professions: ['backend', 'data-science', 'software-engineering'],
    related: ['variavel', 'condicional', 'laco', 'funcao'],
    translations: { en: 'algorithm', es: 'algoritmo', fr: 'algorithme', zh: { hanzi: '算法', pinyin: 'suànfǎ' } },
  },
  {
    id: 'variavel',
    name: 'Variável',
    category: 'Programação',
    simple: 'Uma "caixa com etiqueta" que guarda uma informação para usar depois.',
    technical:
      'Nome associado a um valor armazenado em memória. Em linguagens dinâmicas, como Python, o tipo é definido pelo valor atribuído.',
    example: 'pontos = 10  →  a caixa "pontos" guarda o número 10.',
    professions: ['frontend', 'backend', 'data-science'],
    related: ['algoritmo', 'memoria-ram', 'funcao'],
    translations: { en: 'variable', es: 'variable', fr: 'variable', zh: { hanzi: '变量', pinyin: 'biànliàng' } },
  },
  {
    id: 'condicional',
    name: 'Condicional',
    category: 'Programação',
    simple: 'Uma decisão no código: SE algo for verdade, faça isto; SENÃO, faça aquilo.',
    technical:
      'Estrutura de controle (if/else) que avalia uma expressão booleana e desvia o fluxo de execução conforme o resultado.',
    example: 'if chovendo: print("Leve o guarda-chuva")',
    professions: ['frontend', 'backend', 'qa'],
    related: ['algoritmo', 'laco'],
    translations: { en: 'conditional', es: 'condicional', fr: 'condition', zh: { hanzi: '条件语句', pinyin: 'tiáojiàn yǔjù' } },
  },
  {
    id: 'laco',
    name: 'Laço (loop)',
    category: 'Programação',
    simple: 'Uma forma de repetir passos sem escrever a mesma coisa várias vezes.',
    technical:
      'Estrutura de repetição (for, while) que executa um bloco enquanto uma condição for verdadeira ou para cada item de uma coleção.',
    example: 'for numero in range(1, 11): print(numero)  → conta de 1 a 10.',
    professions: ['backend', 'data-science', 'game-dev'],
    related: ['condicional', 'algoritmo'],
    translations: { en: 'loop', es: 'bucle', fr: 'boucle', zh: { hanzi: '循环', pinyin: 'xúnhuán' } },
    pronunciation: 'lup',
  },
  {
    id: 'funcao',
    name: 'Função',
    category: 'Programação',
    simple: 'Um conjunto de passos com nome, que você pode usar sempre que precisar.',
    technical:
      'Bloco de código reutilizável que recebe parâmetros, executa uma tarefa e pode devolver um valor (retorno).',
    example: 'def media(notas): return sum(notas) / len(notas)',
    professions: ['backend', 'frontend', 'software-engineering'],
    related: ['algoritmo', 'variavel', 'api'],
    translations: { en: 'function', es: 'función', fr: 'fonction', zh: { hanzi: '函数', pinyin: 'hánshù' } },
  },
  {
    id: 'sintaxe',
    name: 'Sintaxe',
    category: 'Programação',
    simple: 'As regras de escrita de uma linguagem — como a gramática do português.',
    technical:
      'Conjunto de regras que define quais combinações de símbolos formam um programa válido. Violações geram erros antes da execução.',
    example: 'Em Python, esquecer os dois-pontos no fim do if é um erro de sintaxe.',
    professions: ['frontend', 'backend', 'qa'],
    related: ['bug', 'depuracao'],
    translations: { en: 'syntax', es: 'sintaxis', fr: 'syntaxe', zh: { hanzi: '语法', pinyin: 'yǔfǎ' } },
  },
  {
    id: 'bug',
    name: 'Bug',
    category: 'Programação',
    simple: 'Um erro no programa que faz ele travar ou fazer algo diferente do esperado.',
    technical:
      'Defeito no software que produz resultado incorreto ou inesperado. Pode ser de sintaxe, de lógica, de integração ou de ambiente.',
    example: 'Um app que soma 12 + 30 e mostra "1230" tem um bug.',
    professions: ['qa', 'backend', 'appsec'],
    related: ['depuracao', 'sintaxe'],
    translations: { en: 'bug', es: 'error (bug)', fr: 'bogue', zh: { hanzi: '程序错误', pinyin: 'chéngxù cuòwù' } },
    pronunciation: 'bâg',
  },
  {
    id: 'depuracao',
    name: 'Depuração (debug)',
    category: 'Programação',
    simple: 'O trabalho de detetive de encontrar e corrigir bugs.',
    technical:
      'Processo de localizar a causa de um defeito, reproduzi-lo, corrigi-lo e verificar a correção — com leitura de código, logs, testes e ferramentas de debugger.',
    example: 'Imprimir o valor de uma variável a cada passo para ver onde a conta dá errado.',
    professions: ['qa', 'backend', 'frontend'],
    related: ['bug', 'sintaxe'],
    translations: { en: 'debugging', es: 'depuración', fr: 'débogage', zh: { hanzi: '调试', pinyin: 'tiáoshì' } },
    pronunciation: 'di-bâg',
  },
  {
    id: 'codigo-fonte',
    name: 'Código-fonte',
    category: 'Programação',
    simple: 'O texto que a pessoa programadora escreve para criar um programa.',
    technical:
      'Conjunto de instruções em linguagem de programação legível por humanos, que é interpretado ou compilado para execução.',
    example: 'Os arquivos .py de um projeto Python são o seu código-fonte.',
    professions: ['frontend', 'backend', 'technical-writer'],
    related: ['sintaxe', 'git'],
    translations: { en: 'source code', es: 'código fuente', fr: 'code source', zh: { hanzi: '源代码', pinyin: 'yuán dàimǎ' } },
  },
  {
    id: 'api',
    name: 'API',
    category: 'Programação',
    simple: 'Um "garçom" entre programas: leva pedidos de um sistema a outro e traz a resposta.',
    technical:
      'Interface de programação de aplicações: contrato que define como sistemas trocam dados e operações, comumente via HTTP com JSON (APIs REST).',
    example: 'O app de clima pede a previsão para a API do serviço meteorológico.',
    professions: ['backend', 'apis', 'fullstack'],
    related: ['servidor', 'funcao', 'banco-de-dados'],
    translations: { en: 'API', es: 'API', fr: 'API', zh: { hanzi: '应用程序接口', pinyin: 'yìngyòng chéngxù jiēkǒu' } },
    pronunciation: 'a-pê-i',
  },
  {
    id: 'frontend',
    name: 'Frontend',
    category: 'UX/UI',
    simple: 'A parte do sistema que você vê e toca: telas, botões e textos.',
    technical:
      'Camada de apresentação de uma aplicação, executada no navegador ou dispositivo, responsável por interface, interação e consumo de APIs.',
    example: 'A tela de login de um site é feita no frontend.',
    professions: ['frontend', 'fullstack', 'ui-designer'],
    related: ['backend', 'interface', 'api'],
    translations: { en: 'front end', es: 'frontend', fr: 'front-end', zh: { hanzi: '前端', pinyin: 'qiánduān' } },
    pronunciation: 'frônt-énd',
  },
  {
    id: 'backend',
    name: 'Backend',
    category: 'Programação',
    simple: 'A parte do sistema que trabalha "nos bastidores": regras, dados e segurança.',
    technical:
      'Camada de servidor que implementa regras de negócio, autenticação, persistência e integrações, expondo-as por APIs.',
    example: 'Quando você faz um Pix, o backend do banco confere o saldo e registra a transferência.',
    professions: ['backend', 'fullstack', 'apis'],
    related: ['frontend', 'api', 'servidor', 'banco-de-dados'],
    translations: { en: 'back end', es: 'backend', fr: 'back-end', zh: { hanzi: '后端', pinyin: 'hòuduān' } },
    pronunciation: 'béck-énd',
  },
  {
    id: 'banco-de-dados',
    name: 'Banco de dados',
    category: 'Banco de dados',
    simple: 'Um lugar organizado para guardar informações e encontrá-las rápido.',
    technical:
      'Sistema que armazena, organiza e recupera dados de forma persistente e consistente. Bancos relacionais organizam dados em tabelas ligadas por chaves.',
    example: 'A lista de alunos de uma escola, com nome, turma e notas.',
    professions: ['dba', 'backend', 'data-engineering'],
    related: ['sql', 'chave-primaria', 'servidor'],
    translations: { en: 'database', es: 'base de datos', fr: 'base de données', zh: { hanzi: '数据库', pinyin: 'shùjùkù' } },
  },
  {
    id: 'sql',
    name: 'SQL',
    category: 'Banco de dados',
    simple: 'A língua usada para fazer perguntas a um banco de dados.',
    technical:
      'Structured Query Language: linguagem declarativa para consultar e manipular dados em bancos relacionais (SELECT, INSERT, UPDATE, DELETE).',
    example: 'SELECT nome FROM alunos WHERE nota >= 6;',
    professions: ['dba', 'data-science', 'bi'],
    related: ['banco-de-dados', 'chave-primaria'],
    translations: { en: 'SQL', es: 'SQL', fr: 'SQL', zh: { hanzi: '结构化查询语言', pinyin: 'jiégòuhuà cháxún yǔyán' } },
    pronunciation: 'ésse-quê-éle ou "síquel"',
  },
  {
    id: 'chave-primaria',
    name: 'Chave primária',
    category: 'Banco de dados',
    simple: 'Um código único que identifica cada registro — como o número da matrícula.',
    technical:
      'Coluna (ou conjunto de colunas) cujo valor é único e não nulo, identificando cada linha de uma tabela e permitindo relacionamentos por chave estrangeira.',
    example: 'Dois alunos podem ter o mesmo nome, mas nunca a mesma matrícula.',
    professions: ['dba', 'backend', 'data-engineering'],
    related: ['banco-de-dados', 'sql'],
    translations: { en: 'primary key', es: 'clave primaria', fr: 'clé primaire', zh: { hanzi: '主键', pinyin: 'zhǔjiàn' } },
  },
  {
    id: 'hardware',
    name: 'Hardware',
    category: 'Hardware',
    simple: 'A parte física do computador: o que dá para tocar.',
    technical:
      'Componentes físicos de um sistema computacional: processador, memória, armazenamento, placas e periféricos.',
    example: 'Tela, teclado, processador e bateria do celular são hardware.',
    professions: ['embedded', 'sysadmin'],
    related: ['software', 'cpu', 'memoria-ram'],
    translations: { en: 'hardware', es: 'hardware', fr: 'matériel', zh: { hanzi: '硬件', pinyin: 'yìngjiàn' } },
    pronunciation: 'rárd-uér',
  },
  {
    id: 'software',
    name: 'Software',
    category: 'Hardware',
    simple: 'Os programas: as instruções que dizem ao hardware o que fazer.',
    technical:
      'Conjunto de programas, dados e instruções executados pelo hardware — de sistemas operacionais a aplicativos.',
    example: 'O sistema do celular e os apps instalados são software.',
    professions: ['software-engineering', 'frontend', 'backend'],
    related: ['hardware', 'codigo-fonte'],
    translations: { en: 'software', es: 'software', fr: 'logiciel', zh: { hanzi: '软件', pinyin: 'ruǎnjiàn' } },
    pronunciation: 'sóft-uér',
  },
  {
    id: 'cpu',
    name: 'Processador (CPU)',
    category: 'Hardware',
    simple: 'O "cérebro de contas" do computador: executa as instruções, uma após a outra, muito rápido.',
    technical:
      'Unidade central de processamento: busca, decodifica e executa instruções; desempenho depende de núcleos, frequência, cache e arquitetura.',
    example: 'Um processador moderno executa bilhões de instruções por segundo.',
    professions: ['embedded', 'sysadmin'],
    related: ['hardware', 'memoria-ram'],
    translations: { en: 'processor (CPU)', es: 'procesador', fr: 'processeur', zh: { hanzi: '中央处理器', pinyin: 'zhōngyāng chǔlǐqì' } },
  },
  {
    id: 'memoria-ram',
    name: 'Memória RAM',
    category: 'Hardware',
    simple: 'A "mesa de trabalho" do computador: guarda o que está em uso agora.',
    technical:
      'Memória volátil de acesso aleatório, usada para dados e programas em execução. Perde o conteúdo quando o aparelho desliga.',
    example: 'Abrir muitos apps ao mesmo tempo ocupa mais memória RAM.',
    professions: ['embedded', 'sysadmin', 'game-dev'],
    related: ['cpu', 'variavel'],
    translations: { en: 'RAM', es: 'memoria RAM', fr: 'mémoire vive', zh: { hanzi: '内存', pinyin: 'nèicún' } },
  },
  {
    id: 'endereco-ip',
    name: 'Endereço IP',
    category: 'Redes',
    simple: 'O "endereço da casa" de um aparelho na rede, para os dados chegarem ao lugar certo.',
    technical:
      'Identificador numérico de uma interface em uma rede IP (IPv4, como 192.168.0.10, ou IPv6). Usado para roteamento de pacotes.',
    example: 'Seu celular recebe um IP do roteador quando entra no Wi-Fi.',
    professions: ['network-admin', 'soc-analyst', 'cloud-engineer'],
    related: ['dns', 'roteador', 'servidor'],
    translations: { en: 'IP address', es: 'dirección IP', fr: 'adresse IP', zh: { hanzi: 'IP地址', pinyin: 'IP dìzhǐ' } },
  },
  {
    id: 'dns',
    name: 'DNS',
    category: 'Redes',
    simple: 'A "agenda de contatos" da internet: troca nomes de sites por endereços IP.',
    technical:
      'Domain Name System: sistema hierárquico e distribuído que resolve nomes de domínio em registros (A, AAAA, MX, CNAME…).',
    example: 'Você digita kivo.app e o DNS descobre qual servidor responde por esse nome.',
    professions: ['network-admin', 'devops', 'security-analyst'],
    related: ['endereco-ip', 'servidor'],
    translations: { en: 'DNS', es: 'DNS', fr: 'DNS', zh: { hanzi: '域名系统', pinyin: 'yùmíng xìtǒng' } },
    pronunciation: 'dê-éne-ésse',
  },
  {
    id: 'roteador',
    name: 'Roteador',
    category: 'Redes',
    simple: 'O aparelho que decide por onde os dados passam entre redes — como um carteiro.',
    technical:
      'Dispositivo de camada 3 que encaminha pacotes entre redes com base em tabelas de rotas; em casa, costuma acumular Wi-Fi, NAT e DHCP.',
    example: 'O roteador de casa conecta seus aparelhos à internet.',
    professions: ['network-admin', 'cloud-engineer'],
    related: ['endereco-ip', 'firewall'],
    translations: { en: 'router', es: 'enrutador', fr: 'routeur', zh: { hanzi: '路由器', pinyin: 'lùyóuqì' } },
  },
  {
    id: 'servidor',
    name: 'Servidor',
    category: 'Infraestrutura',
    simple: 'Um computador que fica ligado para atender pedidos de outros aparelhos.',
    technical:
      'Máquina (física ou virtual) ou processo que fornece serviços pela rede — páginas web, APIs, arquivos, bancos de dados.',
    example: 'Quando você abre um vídeo, um servidor envia os dados para seu celular.',
    professions: ['sysadmin', 'devops', 'backend'],
    related: ['api', 'nuvem', 'endereco-ip'],
    translations: { en: 'server', es: 'servidor', fr: 'serveur', zh: { hanzi: '服务器', pinyin: 'fúwùqì' } },
  },
  {
    id: 'firewall',
    name: 'Firewall',
    category: 'Segurança',
    simple: 'Um "porteiro" da rede: deixa passar só o tráfego permitido.',
    technical:
      'Controle de segurança que filtra tráfego de rede com base em regras (portas, protocolos, origem/destino, aplicação).',
    example: 'Bloquear acessos externos ao banco de dados, liberando só o servidor da aplicação.',
    professions: ['security-analyst', 'network-admin', 'cloud-security'],
    related: ['roteador', 'endereco-ip'],
    translations: { en: 'firewall', es: 'cortafuegos', fr: 'pare-feu', zh: { hanzi: '防火墙', pinyin: 'fánghuǒqiáng' } },
    pronunciation: 'fáier-uól',
  },
  {
    id: 'phishing',
    name: 'Phishing',
    category: 'Segurança',
    simple: 'Golpe que usa mensagens falsas para enganar alguém e roubar dados.',
    technical:
      'Técnica de engenharia social que imita fontes confiáveis (e-mail, SMS, sites) para obter credenciais, dados ou induzir ações.',
    example: 'Um SMS dizendo "seu pacote está retido, clique aqui" com link falso.',
    professions: ['security-analyst', 'soc-analyst', 'blue-team'],
    related: ['autenticacao', 'criptografia'],
    translations: { en: 'phishing', es: 'phishing', fr: 'hameçonnage', zh: { hanzi: '网络钓鱼', pinyin: 'wǎngluò diàoyú' } },
    pronunciation: 'fíxin',
  },
  {
    id: 'criptografia',
    name: 'Criptografia',
    category: 'Segurança',
    simple: 'Transformar uma mensagem em "código secreto" que só quem tem a chave consegue ler.',
    technical:
      'Uso de algoritmos matemáticos para garantir confidencialidade, integridade e autenticidade (cifras simétricas, assimétricas, hashes).',
    example: 'O cadeado no navegador indica que a conexão com o site é criptografada (HTTPS).',
    professions: ['security-analyst', 'appsec', 'blockchain'],
    related: ['autenticacao', 'phishing'],
    translations: { en: 'cryptography', es: 'criptografía', fr: 'cryptographie', zh: { hanzi: '密码学', pinyin: 'mìmǎxué' } },
  },
  {
    id: 'autenticacao',
    name: 'Autenticação',
    category: 'Segurança',
    simple: 'Provar que você é você — com senha, código ou biometria.',
    technical:
      'Verificação de identidade de um usuário ou sistema. Pode combinar fatores (algo que você sabe, tem ou é) — a autenticação multifator.',
    example: 'Entrar no app com senha e um código enviado ao celular.',
    professions: ['appsec', 'backend', 'security-analyst'],
    related: ['criptografia', 'phishing', 'api'],
    translations: { en: 'authentication', es: 'autenticación', fr: 'authentification', zh: { hanzi: '身份验证', pinyin: 'shēnfèn yànzhèng' } },
  },
  {
    id: 'inteligencia-artificial',
    name: 'Inteligência artificial',
    category: 'Inteligência artificial',
    simple: 'Programas que aprendem padrões a partir de exemplos para realizar tarefas.',
    technical:
      'Campo da computação que desenvolve sistemas capazes de executar tarefas associadas à inteligência humana, como reconhecimento de padrões, linguagem e decisão — hoje majoritariamente via aprendizado de máquina.',
    example: 'Um app que reconhece a planta de uma foto.',
    professions: ['ai-engineer', 'ml-engineer', 'ai-analyst'],
    related: ['llm', 'prompt'],
    translations: {
      en: 'artificial intelligence',
      es: 'inteligencia artificial',
      fr: 'intelligence artificielle',
      zh: { hanzi: '人工智能', pinyin: 'réngōng zhìnéng' },
    },
  },
  {
    id: 'llm',
    name: 'Modelo de linguagem (LLM)',
    category: 'Inteligência artificial',
    simple: 'Uma IA treinada com muito texto, capaz de escrever e responder perguntas.',
    technical:
      'Large Language Model: rede neural treinada em grandes volumes de texto para prever a próxima unidade de texto (token). Pode errar com segurança — respostas precisam ser verificadas.',
    example: 'Assistentes que geram código ou resumos a partir de uma instrução.',
    professions: ['ai-engineer', 'llm-specialist', 'prompt-engineer'],
    related: ['inteligencia-artificial', 'prompt'],
    translations: {
      en: 'large language model',
      es: 'modelo de lenguaje grande',
      fr: 'grand modèle de langage',
      zh: { hanzi: '大语言模型', pinyin: 'dà yǔyán móxíng' },
    },
    pronunciation: 'éle-éle-ême',
  },
  {
    id: 'prompt',
    name: 'Prompt',
    category: 'Inteligência artificial',
    simple: 'A instrução que você escreve para uma IA.',
    technical:
      'Entrada textual (e contexto) enviada a um modelo de linguagem. Prompts claros definem objetivo, contexto, restrições e formato da resposta.',
    example: '"Explique variáveis para uma criança de 10 anos, em 3 frases."',
    professions: ['prompt-engineer', 'vibe-coder', 'ai-analyst'],
    related: ['llm', 'inteligencia-artificial'],
    translations: { en: 'prompt', es: 'prompt (instrucción)', fr: 'requête (prompt)', zh: { hanzi: '提示词', pinyin: 'tíshìcí' } },
    pronunciation: 'prômpt',
  },
  {
    id: 'nuvem',
    name: 'Computação em nuvem',
    category: 'Cloud',
    simple: 'Usar computadores de outra empresa pela internet, pagando pelo que usar.',
    technical:
      'Modelo de entrega sob demanda de recursos computacionais (servidores, armazenamento, bancos, IA) com elasticidade e cobrança por uso.',
    example: 'Fotos do celular salvas automaticamente "na nuvem".',
    professions: ['cloud-engineer', 'devops', 'sre'],
    related: ['servidor', 'deploy'],
    translations: { en: 'cloud computing', es: 'computación en la nube', fr: 'informatique en nuage', zh: { hanzi: '云计算', pinyin: 'yún jìsuàn' } },
  },
  {
    id: 'deploy',
    name: 'Deploy',
    category: 'Infraestrutura',
    simple: 'Colocar uma nova versão do sistema no ar para as pessoas usarem.',
    technical:
      'Implantação: processo de publicar uma versão do software em um ambiente (homologação, produção), idealmente automatizado e reversível.',
    example: 'A equipe faz o deploy da correção e o app volta a funcionar.',
    professions: ['devops', 'sre', 'platform-engineer'],
    related: ['git', 'nuvem', 'servidor'],
    translations: { en: 'deployment', es: 'despliegue', fr: 'déploiement', zh: { hanzi: '部署', pinyin: 'bùshǔ' } },
    pronunciation: 'di-plói',
  },
  {
    id: 'git',
    name: 'Git',
    category: 'Infraestrutura',
    simple: 'Um "histórico de versões" do código: guarda cada mudança e quem fez.',
    technical:
      'Sistema de controle de versão distribuído: commits, branches e merges permitem trabalho paralelo e rastreabilidade.',
    example: 'Voltar o projeto para como estava ontem, antes de um erro.',
    professions: ['frontend', 'backend', 'devops'],
    related: ['deploy', 'codigo-fonte'],
    translations: { en: 'Git', es: 'Git', fr: 'Git', zh: { hanzi: 'Git 版本控制', pinyin: 'Git bǎnběn kòngzhì' } },
    pronunciation: 'guít',
  },
  {
    id: 'interface',
    name: 'Interface (UI)',
    category: 'UX/UI',
    simple: 'Tudo o que você vê e usa para conversar com um sistema: telas, botões, menus.',
    technical:
      'User Interface: camada visual e interativa de um produto — layout, tipografia, cores, componentes e estados.',
    example: 'O botão "Continuar" desta tela faz parte da interface.',
    professions: ['ui-designer', 'frontend', 'product-designer'],
    related: ['ux', 'frontend'],
    translations: { en: 'user interface', es: 'interfaz de usuario', fr: 'interface utilisateur', zh: { hanzi: '用户界面', pinyin: 'yònghù jièmiàn' } },
  },
  {
    id: 'ux',
    name: 'Experiência do usuário (UX)',
    category: 'UX/UI',
    simple: 'Como é usar algo: se é fácil, claro e agradável.',
    technical:
      'User Experience: disciplina que estuda necessidades, comportamento e contexto das pessoas para projetar produtos úteis e usáveis, com pesquisa e testes.',
    example: 'Descobrir em testes que ninguém achava o botão de pagar — e mudá-lo de lugar.',
    professions: ['ux-designer', 'product-designer', 'product-manager'],
    related: ['interface', 'frontend'],
    translations: { en: 'user experience', es: 'experiencia de usuario', fr: 'expérience utilisateur', zh: { hanzi: '用户体验', pinyin: 'yònghù tǐyàn' } },
    pronunciation: 'iú-écs',
  },
];

export const termById = (id: string): Term | undefined => terms.find((t) => t.id === id);
