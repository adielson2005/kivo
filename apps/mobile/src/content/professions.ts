import type { CategoryKey } from '@/theme/tokens';

export type AreaId = 'dev' | 'ai' | 'security' | 'infra' | 'other';
export type Level = 'Básico' | 'Intermediário' | 'Avançado';
export type ModuleKind = 'lesson' | 'game' | 'project' | 'assessment';

export const areas: { id: AreaId; name: string; category: CategoryKey }[] = [
  { id: 'dev', name: 'Desenvolvimento', category: 'dev' },
  { id: 'ai', name: 'IA e dados', category: 'ai' },
  { id: 'security', name: 'Cibersegurança', category: 'security' },
  { id: 'infra', name: 'Infraestrutura', category: 'infra' },
  { id: 'other', name: 'Produto, design e outras', category: 'design' },
];

export type ProfessionDetail = {
  description: string;
  responsibilities: string[];
  tools: string[];
  technologies: string[];
  skills: string[];
  prerequisites: string[];
  projects: string[];
  competences: string[];
  modules: { level: Level; title: string; kind: ModuleKind }[];
};

export type Profession = { id: string; name: string; area: AreaId; oneLiner: string; detail?: ProfessionDetail };

/** Módulos de referência por área, usados enquanto o perfil completo de uma profissão está em produção. */
export const areaModules: Record<AreaId, ProfessionDetail['modules']> = {
  dev: [
    { level: 'Básico', title: 'Git e versionamento', kind: 'lesson' },
    { level: 'Básico', title: 'Primeiro projeto guiado', kind: 'project' },
    { level: 'Intermediário', title: 'APIs e integração', kind: 'lesson' },
    { level: 'Intermediário', title: 'Testes automatizados', kind: 'lesson' },
    { level: 'Avançado', title: 'Arquitetura e escalabilidade', kind: 'lesson' },
  ],
  ai: [
    { level: 'Básico', title: 'Python para dados', kind: 'lesson' },
    { level: 'Básico', title: 'Estatística essencial', kind: 'lesson' },
    { level: 'Intermediário', title: 'Aprendizado de máquina', kind: 'lesson' },
    { level: 'Intermediário', title: 'Avaliar respostas de IA', kind: 'game' },
    { level: 'Avançado', title: 'IA em produção', kind: 'project' },
  ],
  security: [
    { level: 'Básico', title: 'Redes e TCP/IP', kind: 'lesson' },
    { level: 'Básico', title: 'Linux para segurança', kind: 'lesson' },
    { level: 'Intermediário', title: 'OWASP Top 10', kind: 'lesson' },
    { level: 'Intermediário', title: 'Análise de logs', kind: 'game' },
    { level: 'Avançado', title: 'Laboratório isolado', kind: 'project' },
  ],
  infra: [
    { level: 'Básico', title: 'Redes e DNS', kind: 'lesson' },
    { level: 'Básico', title: 'Linux e terminal', kind: 'lesson' },
    { level: 'Intermediário', title: 'Containers', kind: 'lesson' },
    { level: 'Intermediário', title: 'CI/CD', kind: 'lesson' },
    { level: 'Avançado', title: 'Observabilidade e confiabilidade', kind: 'project' },
  ],
  other: [
    { level: 'Básico', title: 'Como software é feito', kind: 'lesson' },
    { level: 'Básico', title: 'Comunicação com times técnicos', kind: 'lesson' },
    { level: 'Intermediário', title: 'Métricas e qualidade', kind: 'lesson' },
    { level: 'Intermediário', title: 'Estudo de caso', kind: 'project' },
    { level: 'Avançado', title: 'Projeto de portfólio', kind: 'project' },
  ],
};

export const professions: Profession[] = [
  // ── Desenvolvimento ──
  {
    id: 'frontend',
    name: 'Desenvolvimento Frontend',
    area: 'dev',
    oneLiner: 'Constrói as telas que as pessoas veem e usam em sites e sistemas.',
    detail: {
      description:
        'Quem trabalha com frontend transforma designs em interfaces que funcionam: rápidas, acessíveis e agradáveis de usar no celular e no computador.',
      responsibilities: [
        'Construir telas a partir de protótipos de design',
        'Garantir que o site funcione bem em qualquer tamanho de tela',
        'Conectar a interface a APIs e tratar erros com clareza',
        'Cuidar de acessibilidade e desempenho',
      ],
      tools: ['VS Code', 'Git', 'Navegador e DevTools', 'Figma'],
      technologies: ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'React'],
      skills: ['Lógica de programação', 'Olhar para detalhes visuais', 'Empatia com quem usa', 'Comunicação com design'],
      prerequisites: ['Nenhum — começamos pelos fundamentos de lógica'],
      projects: ['Página pessoal responsiva', 'Lista de tarefas com filtros', 'App de clima consumindo uma API'],
      competences: ['Interfaces responsivas', 'Componentização', 'Consumo de APIs', 'Acessibilidade digital'],
      modules: [
        { level: 'Básico', title: 'HTML: a estrutura da página', kind: 'lesson' },
        { level: 'Básico', title: 'CSS: cores, espaços e layout', kind: 'lesson' },
        { level: 'Básico', title: 'Construtor de Interfaces', kind: 'game' },
        { level: 'Básico', title: 'Projeto: página pessoal', kind: 'project' },
        { level: 'Intermediário', title: 'JavaScript no navegador', kind: 'lesson' },
        { level: 'Intermediário', title: 'TypeScript', kind: 'lesson' },
        { level: 'Intermediário', title: 'React e componentes', kind: 'lesson' },
        { level: 'Intermediário', title: 'Projeto: app de clima', kind: 'project' },
        { level: 'Avançado', title: 'Desempenho e acessibilidade', kind: 'lesson' },
        { level: 'Avançado', title: 'Avaliação final de frontend', kind: 'assessment' },
      ],
    },
  },
  {
    id: 'backend',
    name: 'Desenvolvimento Backend',
    area: 'dev',
    oneLiner: 'Cria as regras, os dados e as APIs que funcionam por trás dos apps.',
    detail: {
      description:
        'Backend é o "motor" dos sistemas: guarda dados com segurança, aplica regras de negócio e oferece APIs para apps e sites.',
      responsibilities: [
        'Projetar e construir APIs',
        'Modelar e consultar bancos de dados',
        'Implementar autenticação e permissões',
        'Escrever testes e monitorar erros em produção',
      ],
      tools: ['VS Code', 'Git', 'Terminal', 'Postman/Insomnia', 'Docker'],
      technologies: ['Python', 'SQL', 'PostgreSQL', 'FastAPI', 'Redis'],
      skills: ['Lógica e algoritmos', 'Organização de código', 'Pensamento em segurança', 'Investigação de problemas'],
      prerequisites: ['Nenhum — começamos pelos fundamentos de lógica'],
      projects: ['API de lista de tarefas', 'Sistema de login seguro', 'Encurtador de links com banco de dados'],
      competences: ['Modelagem de dados', 'APIs REST', 'Autenticação', 'Testes automatizados'],
      modules: [
        { level: 'Básico', title: 'Python: primeiros programas', kind: 'lesson' },
        { level: 'Básico', title: 'Banco de dados e SQL', kind: 'lesson' },
        { level: 'Básico', title: 'Jogo: Banco de Dados', kind: 'game' },
        { level: 'Intermediário', title: 'HTTP e APIs REST', kind: 'lesson' },
        { level: 'Intermediário', title: 'Autenticação e segurança', kind: 'lesson' },
        { level: 'Intermediário', title: 'Projeto: API de tarefas', kind: 'project' },
        { level: 'Avançado', title: 'Filas, cache e escalabilidade', kind: 'lesson' },
        { level: 'Avançado', title: 'Avaliação final de backend', kind: 'assessment' },
      ],
    },
  },
  { id: 'fullstack', name: 'Desenvolvimento Fullstack', area: 'dev', oneLiner: 'Atua do frontend ao backend, entregando funcionalidades completas.' },
  { id: 'android', name: 'Mobile Android', area: 'dev', oneLiner: 'Cria apps nativos para Android com Kotlin e Jetpack Compose.' },
  { id: 'ios', name: 'Mobile iOS', area: 'dev', oneLiner: 'Cria apps nativos para iPhone e iPad com Swift e SwiftUI.' },
  { id: 'cross-platform', name: 'Desenvolvimento multiplataforma', area: 'dev', oneLiner: 'Um código, vários sistemas: apps com React Native ou Flutter.' },
  { id: 'desktop', name: 'Desenvolvimento Desktop', area: 'dev', oneLiner: 'Programas para Windows, macOS e Linux.' },
  { id: 'game-dev', name: 'Desenvolvimento de Jogos', area: 'dev', oneLiner: 'Programa a lógica, a física e as interações de jogos.' },
  { id: 'apis', name: 'Desenvolvimento de APIs', area: 'dev', oneLiner: 'Projeta contratos e integrações entre sistemas.' },
  { id: 'software-engineering', name: 'Engenharia de Software', area: 'dev', oneLiner: 'Aplica métodos para construir software confiável em equipe.' },
  { id: 'software-architecture', name: 'Arquitetura de Software', area: 'dev', oneLiner: 'Decide a estrutura de sistemas grandes e suas trocas de custo e benefício.' },
  { id: 'embedded', name: 'Sistemas Embarcados', area: 'dev', oneLiner: 'Programa dispositivos físicos: sensores, eletrodomésticos, veículos.' },
  // ── IA e dados ──
  { id: 'ai-analyst', name: 'Analista de IA', area: 'ai', oneLiner: 'Avalia onde e como usar IA com segurança em processos reais.' },
  {
    id: 'ai-engineer',
    name: 'Engenharia de IA',
    area: 'ai',
    oneLiner: 'Integra modelos de IA em produtos, com qualidade, custo e segurança.',
    detail: {
      description:
        'Engenharia de IA leva modelos para o mundo real: escolhe o modelo certo, conecta a dados e sistemas, mede a qualidade e protege contra erros e abusos.',
      responsibilities: [
        'Integrar modelos de linguagem a produtos por APIs',
        'Criar e avaliar prompts e conjuntos de teste',
        'Conectar a IA a dados com recuperação de contexto',
        'Monitorar custo, latência, qualidade e segurança',
      ],
      tools: ['Python', 'Jupyter', 'Git', 'APIs de modelos de IA'],
      technologies: ['Python', 'LLMs', 'Bancos vetoriais', 'FastAPI'],
      skills: ['Pensamento crítico', 'Experimentação', 'Programação', 'Ética e uso responsável'],
      prerequisites: ['Fundamentos de lógica', 'Python básico'],
      projects: ['Assistente que responde sobre um documento', 'Avaliador automático de respostas', 'Classificador de mensagens'],
      competences: ['Engenharia de prompts', 'Avaliação de modelos', 'Integração de IA', 'Uso responsável'],
      modules: [
        { level: 'Básico', title: 'O que é IA (sem mistério)', kind: 'lesson' },
        { level: 'Básico', title: 'Python para IA', kind: 'lesson' },
        { level: 'Básico', title: 'Desafio de IA', kind: 'game' },
        { level: 'Intermediário', title: 'Modelos de linguagem e prompts', kind: 'lesson' },
        { level: 'Intermediário', title: 'Avaliação e testes de IA', kind: 'lesson' },
        { level: 'Intermediário', title: 'Projeto: assistente de documentos', kind: 'project' },
        { level: 'Avançado', title: 'Agentes e ferramentas', kind: 'lesson' },
        { level: 'Avançado', title: 'Segurança: prompt injection', kind: 'lesson' },
      ],
    },
  },
  { id: 'ml-engineer', name: 'Machine Learning', area: 'ai', oneLiner: 'Treina e melhora modelos que aprendem com dados.' },
  {
    id: 'data-science',
    name: 'Ciência de Dados',
    area: 'ai',
    oneLiner: 'Encontra respostas em dados para ajudar pessoas a decidir.',
    detail: {
      description:
        'Ciência de dados combina programação, estatística e curiosidade para responder perguntas: quem compra mais, o que causa um problema, o que deve acontecer amanhã.',
      responsibilities: [
        'Coletar, limpar e organizar dados',
        'Explorar dados com gráficos e estatística',
        'Construir modelos de previsão',
        'Comunicar resultados de forma clara',
      ],
      tools: ['Python', 'Jupyter', 'SQL', 'Planilhas'],
      technologies: ['Python', 'Pandas', 'SQL', 'Visualização de dados'],
      skills: ['Curiosidade', 'Estatística', 'Comunicação', 'Pensamento crítico'],
      prerequisites: ['Fundamentos de lógica', 'Matemática básica'],
      projects: ['Análise de dados abertos da sua cidade', 'Painel de vendas', 'Previsão simples de demanda'],
      competences: ['Análise exploratória', 'SQL', 'Visualização', 'Modelos preditivos'],
      modules: [
        { level: 'Básico', title: 'Python para dados', kind: 'lesson' },
        { level: 'Básico', title: 'SQL: perguntando aos dados', kind: 'lesson' },
        { level: 'Básico', title: 'Jogo: Banco de Dados', kind: 'game' },
        { level: 'Intermediário', title: 'Estatística na prática', kind: 'lesson' },
        { level: 'Intermediário', title: 'Gráficos que explicam', kind: 'lesson' },
        { level: 'Intermediário', title: 'Projeto: dados da sua cidade', kind: 'project' },
        { level: 'Avançado', title: 'Modelos de previsão', kind: 'lesson' },
      ],
    },
  },
  { id: 'data-engineering', name: 'Engenharia de Dados', area: 'ai', oneLiner: 'Constrói os encanamentos que levam dados de um lugar a outro.' },
  { id: 'genai', name: 'IA Generativa', area: 'ai', oneLiner: 'Cria soluções que geram texto, imagem e código com IA.' },
  { id: 'llm-specialist', name: 'Especialista em LLMs', area: 'ai', oneLiner: 'Ajusta, avalia e aplica grandes modelos de linguagem.' },
  { id: 'ai-agents', name: 'Agentes de IA', area: 'ai', oneLiner: 'Projeta IAs que usam ferramentas para executar tarefas em etapas.' },
  { id: 'mlops', name: 'MLOps', area: 'ai', oneLiner: 'Coloca modelos em produção e cuida deles depois do lançamento.' },
  { id: 'ai-automation', name: 'Automação com IA', area: 'ai', oneLiner: 'Automatiza processos de empresas combinando IA e integrações.' },
  // ── Cibersegurança ──
  {
    id: 'security-analyst',
    name: 'Analista de Segurança',
    area: 'security',
    oneLiner: 'Protege pessoas, sistemas e dados contra ataques e falhas.',
    detail: {
      description:
        'Analistas de segurança previnem, detectam e respondem a incidentes. Entendem como ataques funcionam para defender — sempre em ambientes autorizados.',
      responsibilities: [
        'Monitorar alertas e investigar comportamentos suspeitos',
        'Analisar logs e tráfego de rede',
        'Orientar equipes sobre boas práticas e phishing',
        'Responder a incidentes e documentar lições aprendidas',
      ],
      tools: ['SIEM', 'Wireshark', 'Terminal Linux', 'Ferramentas de varredura em laboratório'],
      technologies: ['Redes TCP/IP', 'Linux', 'Criptografia', 'OWASP Top 10'],
      skills: ['Atenção a detalhes', 'Investigação', 'Ética', 'Comunicação em crise'],
      prerequisites: ['Fundamentos de lógica', 'Noções de redes'],
      projects: ['Investigação de incidente em laboratório', 'Campanha educativa de phishing simulado', 'Hardening de um servidor de teste'],
      competences: ['Análise de logs', 'Resposta a incidentes', 'Segurança de redes', 'Conscientização'],
      modules: [
        { level: 'Básico', title: 'Redes, IP e DNS', kind: 'lesson' },
        { level: 'Básico', title: 'Monte sua Rede', kind: 'game' },
        { level: 'Básico', title: 'Senhas, autenticação e phishing', kind: 'lesson' },
        { level: 'Intermediário', title: 'OWASP Top 10', kind: 'lesson' },
        { level: 'Intermediário', title: 'Detetive Digital: análise de logs', kind: 'game' },
        { level: 'Intermediário', title: 'Laboratório: SQL Injection', kind: 'project' },
        { level: 'Avançado', title: 'Resposta a incidentes', kind: 'lesson' },
        { level: 'Avançado', title: 'Avaliação final de segurança', kind: 'assessment' },
      ],
    },
  },
  { id: 'soc-analyst', name: 'Analista SOC', area: 'security', oneLiner: 'Monitora alertas 24 horas e investiga ameaças em tempo real.' },
  { id: 'pentester', name: 'Pentester', area: 'security', oneLiner: 'Testa sistemas, com autorização, para achar falhas antes dos atacantes.' },
  { id: 'ethical-hacker', name: 'Ethical Hacker', area: 'security', oneLiner: 'Usa técnicas de ataque de forma ética e autorizada para fortalecer defesas.' },
  { id: 'red-team', name: 'Red Team', area: 'security', oneLiner: 'Simula adversários reais em exercícios autorizados.' },
  { id: 'blue-team', name: 'Blue Team', area: 'security', oneLiner: 'Defende, detecta e responde a ataques.' },
  { id: 'purple-team', name: 'Purple Team', area: 'security', oneLiner: 'Une ataque e defesa para melhorar a detecção.' },
  { id: 'appsec', name: 'Segurança de Aplicações', area: 'security', oneLiner: 'Ajuda times de desenvolvimento a escrever código seguro.' },
  { id: 'forensics', name: 'Forense Digital', area: 'security', oneLiner: 'Coleta e analisa evidências digitais após incidentes.' },
  { id: 'threat-hunting', name: 'Threat Hunting', area: 'security', oneLiner: 'Procura ativamente ameaças escondidas nos sistemas.' },
  { id: 'cloud-security', name: 'Cloud Security', area: 'security', oneLiner: 'Protege ambientes e dados na nuvem.' },
  { id: 'devsecops', name: 'DevSecOps', area: 'security', oneLiner: 'Coloca segurança automatizada em todo o ciclo de entrega.' },
  // ── Infraestrutura ──
  {
    id: 'devops',
    name: 'DevOps',
    area: 'infra',
    oneLiner: 'Automatiza a entrega de software do código até a produção.',
    detail: {
      description:
        'DevOps aproxima desenvolvimento e operação: automatiza testes, builds e deploys, e cuida para que o sistema continue no ar com qualidade.',
      responsibilities: [
        'Criar pipelines de integração e entrega contínuas',
        'Empacotar aplicações em containers',
        'Gerenciar ambientes de homologação e produção',
        'Monitorar saúde dos sistemas e responder a falhas',
      ],
      tools: ['Git', 'GitHub Actions', 'Docker', 'Terminal Linux'],
      technologies: ['Linux', 'Containers', 'Nuvem', 'Infraestrutura como código'],
      skills: ['Automação', 'Resolução de problemas', 'Colaboração', 'Calma sob pressão'],
      prerequisites: ['Fundamentos de lógica', 'Noções de terminal'],
      projects: ['Pipeline que testa e publica um site', 'Aplicação em containers', 'Painel de monitoramento'],
      competences: ['CI/CD', 'Containers', 'Observabilidade', 'Automação'],
      modules: [
        { level: 'Básico', title: 'Linux e terminal', kind: 'lesson' },
        { level: 'Básico', title: 'Git na prática', kind: 'lesson' },
        { level: 'Intermediário', title: 'Containers com Docker', kind: 'lesson' },
        { level: 'Intermediário', title: 'Pipelines de CI/CD', kind: 'lesson' },
        { level: 'Intermediário', title: 'Projeto: deploy automatizado', kind: 'project' },
        { level: 'Avançado', title: 'Kubernetes e orquestração', kind: 'lesson' },
      ],
    },
  },
  { id: 'cloud-engineer', name: 'Cloud Engineer', area: 'infra', oneLiner: 'Projeta e opera sistemas em provedores de nuvem.' },
  { id: 'sre', name: 'SRE', area: 'infra', oneLiner: 'Mede e garante a confiabilidade de serviços em produção.' },
  { id: 'network-admin', name: 'Administração de Redes', area: 'infra', oneLiner: 'Mantém redes rápidas, estáveis e seguras.' },
  { id: 'sysadmin', name: 'Administração de Sistemas', area: 'infra', oneLiner: 'Cuida de servidores, usuários, atualizações e backups.' },
  { id: 'dba', name: 'Administração de Banco de Dados', area: 'infra', oneLiner: 'Garante desempenho, integridade e backup dos dados.' },
  { id: 'platform-engineer', name: 'Engenharia de Plataforma', area: 'infra', oneLiner: 'Cria ferramentas internas para os times entregarem mais rápido.' },
  // ── Outras áreas ──
  { id: 'qa', name: 'QA Engineer', area: 'other', oneLiner: 'Garante qualidade com testes manuais e automatizados.' },
  {
    id: 'ux-designer',
    name: 'UX Designer',
    area: 'other',
    oneLiner: 'Pesquisa pessoas e desenha experiências fáceis de usar.',
    detail: {
      description:
        'UX Design investiga necessidades reais e transforma descobertas em fluxos e telas simples. Testa com pessoas antes de construir.',
      responsibilities: [
        'Conduzir entrevistas e testes de usabilidade',
        'Mapear jornadas e problemas',
        'Desenhar fluxos e protótipos',
        'Trabalhar junto com desenvolvimento e produto',
      ],
      tools: ['Figma', 'FigJam', 'Ferramentas de pesquisa', 'Planilhas'],
      technologies: ['Prototipação', 'Design systems', 'Acessibilidade', 'Noções de HTML e CSS'],
      skills: ['Empatia', 'Escuta', 'Comunicação visual', 'Pensamento crítico'],
      prerequisites: ['Nenhum'],
      projects: ['Redesenho de um app que você usa', 'Teste de usabilidade com 5 pessoas', 'Protótipo navegável'],
      competences: ['Pesquisa com usuários', 'Arquitetura de informação', 'Prototipação', 'Acessibilidade'],
      modules: [
        { level: 'Básico', title: 'O que é experiência do usuário', kind: 'lesson' },
        { level: 'Básico', title: 'Construtor de Interfaces', kind: 'game' },
        { level: 'Intermediário', title: 'Pesquisa e entrevistas', kind: 'lesson' },
        { level: 'Intermediário', title: 'Projeto: teste de usabilidade', kind: 'project' },
        { level: 'Avançado', title: 'Design systems', kind: 'lesson' },
      ],
    },
  },
  { id: 'ui-designer', name: 'UI Designer', area: 'other', oneLiner: 'Cria a aparência das interfaces: cores, tipografia e componentes.' },
  { id: 'product-designer', name: 'Product Designer', area: 'other', oneLiner: 'Une pesquisa, interface e estratégia de produto.' },
  { id: 'systems-analyst', name: 'Analista de Sistemas', area: 'other', oneLiner: 'Traduz necessidades do negócio em requisitos de software.' },
  { id: 'product-manager', name: 'Product Manager', area: 'other', oneLiner: 'Decide o que construir e por quê, junto com o time.' },
  { id: 'bi', name: 'Business Intelligence (BI)', area: 'other', oneLiner: 'Transforma dados em painéis e indicadores para decisões.' },
  { id: 'blockchain', name: 'Blockchain', area: 'other', oneLiner: 'Desenvolve sistemas com registros distribuídos e contratos inteligentes.' },
  { id: 'web3', name: 'Web3', area: 'other', oneLiner: 'Cria aplicações descentralizadas sobre blockchains.' },
  {
    id: 'vibe-coder',
    name: 'Vibe Coder',
    area: 'other',
    oneLiner: 'Constrói software com ferramentas de IA — e entende o que está construindo.',
    detail: {
      description:
        'Vibe coding é desenvolver conversando com ferramentas de IA. O diferencial profissional é entender o código gerado: revisar, testar, proteger e corrigir.',
      responsibilities: [
        'Planejar o que construir antes de pedir à IA',
        'Escrever instruções claras e verificáveis',
        'Revisar, testar e corrigir o código gerado',
        'Cuidar de segurança, dados e deploy',
      ],
      tools: ['Agentes de programação', 'VS Code', 'Git', 'Terminal'],
      technologies: ['JavaScript ou Python', 'APIs', 'Banco de dados', 'Autenticação'],
      skills: ['Lógica', 'Leitura de código', 'Pensamento crítico', 'Comunicação precisa'],
      prerequisites: ['Fundamentos de lógica'],
      projects: ['Site pessoal construído com IA e revisado linha a linha', 'App com login seguro', 'Correção de bugs em código gerado'],
      competences: ['Engenharia de prompts', 'Revisão de código', 'Depuração', 'Segurança básica'],
      modules: [
        { level: 'Básico', title: 'Encontre o Erro: código de IA', kind: 'game' },
        { level: 'Básico', title: 'Planejar e escrever requisitos', kind: 'lesson' },
        { level: 'Básico', title: 'Prompts para programar', kind: 'lesson' },
        { level: 'Intermediário', title: 'Git, testes e revisão', kind: 'lesson' },
        { level: 'Intermediário', title: 'APIs, banco e autenticação', kind: 'lesson' },
        { level: 'Intermediário', title: 'Projeto: app revisado linha a linha', kind: 'project' },
        { level: 'Avançado', title: 'Segurança em código gerado', kind: 'lesson' },
        { level: 'Avançado', title: 'Deploy responsável', kind: 'lesson' },
      ],
    },
  },
  { id: 'prompt-engineer', name: 'Prompt Engineer', area: 'other', oneLiner: 'Projeta e testa instruções para obter bons resultados de IA.' },
  { id: 'technical-writer', name: 'Technical Writer', area: 'other', oneLiner: 'Escreve documentação clara para produtos técnicos.' },
  { id: 'solutions-architect', name: 'Arquiteto de Soluções', area: 'other', oneLiner: 'Desenha soluções técnicas completas para problemas de negócio.' },
];

export const professionById = (id: string) => professions.find((p) => p.id === id);
export const areaById = (id: AreaId) => areas.find((a) => a.id === id)!;
