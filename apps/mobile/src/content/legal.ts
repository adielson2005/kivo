/**
 * Termos de Uso e Política de Privacidade (LGPD — Lei nº 13.709/2018).
 *
 * O texto descreve o que o app e a API fazem de verdade. Mudou algo relevante no tratamento
 * de dados? Atualize o texto e a versão AQUI e em services/api/src/kivo_api/legal.py (um
 * teste da API confere que são iguais): quem aceitou a versão anterior aceita de novo.
 *
 * Antes de publicar para o público, preencha o contato do controlador e do encarregado
 * (EXPO_PUBLIC_PRIVACY_EMAIL) e revise com um profissional de direito.
 */

export const TERMS_VERSION = '2026-12-01';
/** A mesma data, por extenso, para mostrar nas páginas. */
export const TERMS_DATE_LABEL = '1º de dezembro de 2026';

/** Canal do encarregado de dados (DPO). Sem ele definido, o texto aponta para o canal no app. */
export const PRIVACY_EMAIL = process.env.EXPO_PUBLIC_PRIVACY_EMAIL?.trim() || null;

export type LegalDoc = 'privacy' | 'terms';
export type LegalSection = { title: string; paragraphs: string[] };

const contact = PRIVACY_EMAIL
  ? `pelo e-mail ${PRIVACY_EMAIL}`
  : 'pelo canal de contato informado na página do app na loja ou no site';

export const legalDocs: Record<LegalDoc, { title: string; intro: string; sections: LegalSection[] }> = {
  privacy: {
    title: 'Política de Privacidade',
    intro:
      'Esta política explica, em linguagem simples, quais dados o Kivo Lab usa, por quê, por quanto tempo e como você controla tudo isso. Ela segue a Lei Geral de Proteção de Dados (LGPD).',
    sections: [
      {
        title: 'Quem cuida dos seus dados',
        paragraphs: [
          `O Kivo Lab é o controlador dos dados tratados no app e no site. Fale com o nosso encarregado de dados ${contact}.`,
        ],
      },
      {
        title: 'Usar sem conta',
        paragraphs: [
          'Você pode estudar como visitante. Nesse caso, seu progresso, suas preferências e seus favoritos ficam só neste aparelho ou navegador. Nada disso vai para o nosso servidor.',
        ],
      },
      {
        title: 'Quais dados usamos com a sua conta',
        paragraphs: [
          'Conta: nome (como você quer ser chamado), e-mail e faixa etária. A senha nunca é guardada: o servidor guarda só um código derivado dela (hash Argon2id), que não permite descobrir a senha. O app também não guarda a senha no aparelho.',
          'Entrar com Google (opcional): recebemos do Google só o seu nome, o e-mail (confirmado pelo Google) e um código que identifica a sua conta Google, para você entrar sem senha. Não temos acesso à sua senha do Google, a contatos, arquivos ou qualquer outro dado da conta Google.',
          'Perfil (opcional, em Perfil → Editar perfil): foto, nome de usuário (@) e um texto curto "Sobre você". A foto é escolhida por você na galeria — o app não usa a câmera — e o servidor guarda só uma versão pequena (320 × 320), refeita sem os metadados da foto original (como localização e modelo do aparelho). Nome, @, foto e "Sobre você" aparecem para quem procura você em Amigos (pelo @ ou pelo ID) — nunca o e-mail, a idade ou o CPF. Para remover, use "Remover" na foto ou apague o texto.',
          'CPF (adolescentes e adultos, depois de criar a conta): para garantir uma conta por pessoa e evitar contas falsas e perfis duplicados. Não guardamos o número: o servidor guarda só uma impressão dele (um código HMAC feito com uma chave secreta, que não dá para transformar de volta no CPF) e os 2 últimos dígitos, para você reconhecer. O CPF não aparece para ninguém, nem para a nossa equipe. Ao excluir a conta, o CPF fica livre de novo.',
          'Amigos: um ID público de 9 números (para seus amigos acharem você), os pedidos de amizade, as amizades e as pessoas que você bloqueou.',
          'Segurança contra contas duplicadas: quando uma conta tenta usar um CPF que já está em outra, registramos a data, as duas contas, o endereço IP e a impressão do CPF, para a equipe de segurança analisar. A conta que insiste fica travada por 24 horas e pode ser suspensa.',
          'Perfil de estudo: apelido, nível, objetivo, interesses, meta diária e o resultado do diagnóstico inicial — para montar sua trilha.',
          'Preferências: tema, tamanho do texto, leitura facilitada, velocidade da voz, idioma de consulta, competição, vibração e notificações.',
          'Biblioteca: aulas e termos favoritos, profissões salvas e os últimos termos consultados.',
          'Progresso: aulas concluídas, fases dos jogos, respostas, desafios e itens vistos, com data e hora. O XP é calculado pelo servidor a partir disso.',
          'Consentimentos: a versão destes documentos que você aceitou, quando aceitou e, para crianças, quando o responsável autorizou.',
          'Planos pagos (se você assinar): o plano, a situação da assinatura, até quando vale, o valor, a forma (Pix, cartão ou boleto) e a data de cada pagamento. Os dados do cartão ficam só com o Mercado Pago: o Kivo Lab nunca os recebe. No plano Família, o titular vê o nome das contas convidadas; no plano escolar, a escola não recebe dados de estudo do aluno.',
          'Sessão: um código de acesso para você continuar conectado. No celular, ele fica no cofre seguro do sistema (Keychain/Keystore); no site, no armazenamento do navegador. O servidor guarda só um hash dele.',
        ],
      },
      {
        title: 'Para que usamos',
        paragraphs: [
          'Para oferecer o serviço que você pediu: criar a conta, guardar seu progresso e suas escolhas e mostrar tudo de novo em qualquer aparelho (execução de contrato, art. 7º, V).',
          'Para proteger a sua conta e o serviço: limitar tentativas de senha e abusos (legítimo interesse, art. 7º, IX). Para isso usamos o e-mail e o endereço IP por poucos minutos, só na memória do servidor, sem gravar no banco.',
          'Para manter uma conta por pessoa e prevenir fraudes (contas falsas, duplicadas ou criadas para incomodar outras pessoas): a impressão do CPF e o registro das tentativas de conta duplicada (legítimo interesse e prevenção à fraude, art. 7º, IX).',
          'Com o seu consentimento, dado na caixinha do cadastro (art. 7º, I), e, para crianças, com o consentimento específico de um responsável (art. 14).',
        ],
      },
      {
        title: 'Leitura em voz alta',
        paragraphs: [
          'Quando você toca em "Ouvir", o texto da aula é enviado ao nosso servidor para gerar o áudio. Vai só o texto do conteúdo, sem nenhum dado da sua conta. O áudio gerado é guardado pelo texto, sem ligação com quem ouviu.',
        ],
      },
      {
        title: 'O que não fazemos',
        paragraphs: [
          'Não vendemos dados. Não mostramos publicidade. Não usamos rastreadores, cookies de propaganda nem ferramentas de análise de terceiros. Não há conversa entre usuários. Seu perfil só aparece para quem tem conta com CPF confirmado e procura você pelo @ ou pelo ID; quem você bloquear deixa de achar você.',
        ],
      },
      {
        title: 'Crianças e adolescentes',
        paragraphs: [
          'O conteúdo é o mesmo para todas as idades, com linguagem ajustada. Para crianças de até 12 anos, um responsável precisa autorizar o cadastro, e a competição pública começa desligada. Pedimos só os dados necessários para o app funcionar: contas de crianças não têm foto (o mascote é a imagem do perfil) nem o texto "Sobre você", não informam CPF, não usam Amigos e não aparecem nas buscas.',
          'A Área dos responsáveis explica o que a criança vê e como acompanhar.',
        ],
      },
      {
        title: 'Com quem compartilhamos',
        paragraphs: [
          'Só com quem nos ajuda a funcionar, seguindo as nossas instruções: o provedor de hospedagem do servidor e do banco de dados. Esses servidores podem ficar fora do Brasil; nesse caso, a transferência segue o art. 33 da LGPD, com provedores que oferecem proteção adequada.',
          'Pagamentos: o Mercado Pago processa a cobrança. Para a assinatura mensal no cartão, ele recebe o seu e-mail; numa compra única, nenhum dado da conta é enviado — só uma referência aleatória da compra. O Mercado Pago trata os dados de pagamento conforme a política de privacidade dele.',
          'Também podemos ser obrigados a informar dados por ordem judicial ou exigência legal.',
        ],
      },
      {
        title: 'Por quanto tempo guardamos',
        paragraphs: [
          'Enquanto a sua conta existir. Ao excluir a conta, apagamos na hora a conta, o perfil, as preferências, a biblioteca, o progresso e as sessões. Cópias de segurança do provedor são apagadas no prazo dele.',
          'As sessões expiram sozinhas em até 30 dias sem uso.',
          'Os registros de tentativas de conta duplicada ficam enquanto a conta que tentou existir; saem junto com ela.',
        ],
      },
      {
        title: 'Seus direitos e como usar',
        paragraphs: [
          'Pela LGPD (art. 18), você pode: confirmar se tratamos seus dados, ter acesso a eles, corrigir, pedir a exclusão, levar seus dados para outro serviço (portabilidade), saber com quem compartilhamos e retirar o consentimento.',
          'No app, em Perfil → Privacidade e dados, você vê o que guardamos, baixa todos os seus dados num arquivo e exclui a conta. Nome e escolhas se corrigem no próprio app. Para o resto, fale com o encarregado; respondemos em até 15 dias.',
          'Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).',
        ],
      },
      {
        title: 'Como protegemos',
        paragraphs: [
          'Conexão sempre criptografada (HTTPS), senha só como hash Argon2id, sessões que se renovam e podem ser encerradas, limite de tentativas de senha, validação de tudo no servidor e acesso administrativo só para perfis autorizados, com registro de quem fez o quê.',
          'Se acontecer um incidente de segurança que possa causar risco a você, avisaremos você e a ANPD, como manda a lei.',
        ],
      },
      {
        title: 'Mudanças nesta política',
        paragraphs: [
          'Se mudarmos algo importante, avisamos no app e pedimos que você leia e aceite a nova versão antes de continuar.',
        ],
      },
    ],
  },
  terms: {
    title: 'Termos de Uso',
    intro:
      'Estes termos explicam como funciona o Kivo Lab e o que esperamos de quem usa. Ao criar a conta, você concorda com eles e com a Política de Privacidade.',
    sections: [
      {
        title: 'O que é o Kivo Lab',
        paragraphs: [
          'Um app para aprender tecnologia com aulas curtas, jogos, provas e trilhas de carreira. Os fundamentos são gratuitos e continuarão gratuitos.',
          'Esta é uma versão de testes: algumas funções ainda estão sendo construídas e o serviço pode ficar fora do ar para manutenção.',
        ],
      },
      {
        title: 'Sua conta',
        paragraphs: [
          'Use um e-mail seu e uma senha só sua. Você responde pelo que acontece na sua conta; se suspeitar que alguém a usou, fale conosco.',
          'Crianças de até 12 anos só podem ter conta com a autorização de um responsável, que acompanha o uso.',
          'Uma pessoa, uma conta. O cadastro não pede CPF, mas, depois de criar a conta, adolescentes e adultos informam o próprio CPF para continuar. Não use o CPF de outra pessoa: a tentativa é registrada e a conta pode ser travada ou suspensa. Se alguém usou o seu CPF, fale conosco.',
        ],
      },
      {
        title: 'Uso correto',
        paragraphs: [
          'Não tente invadir, sobrecarregar ou burlar o serviço (por exemplo, inventar progresso ou XP), nem usar o app para algo ilegal. Podemos suspender contas que fizerem isso.',
          'Em Amigos, respeite as outras pessoas: nada de insistir com pedidos, se passar por alguém ou incomodar. Quem se sentir incomodado pode bloquear; contas que abusarem podem ser suspensas.',
        ],
      },
      {
        title: 'Conteúdo',
        paragraphs: [
          'As aulas, jogos, textos, imagens, o mascote e a marca Kivo Lab são nossos ou licenciados para nós. Você pode usá-los para estudar; não pode copiá-los para distribuir ou vender.',
          'O conteúdo é educativo e passa por revisão, mas pode ter erros. Se encontrar algum, avise.',
        ],
      },
      {
        title: 'Planos e pagamentos',
        paragraphs: [
          'Os planos pagos (Pro, High, Max, Família e o plano escolar) são opcionais: os fundamentos continuam gratuitos para sempre, e nenhum plano vende XP, ranking ou certificado. Preço, prazo e forma de pagamento aparecem antes de qualquer cobrança.',
          'O pagamento é feito no ambiente do Mercado Pago (Pix, cartão ou boleto). O mensal no cartão renova sozinho a cada mês até ser cancelado, em Planos, sem multa; ao cancelar, o plano vale até o fim do período já pago. Pix, boleto e o anual não renovam.',
          'Só maiores de 18 anos podem contratar. No plano Família, o titular (um adulto) paga e convida até 4 contas por código; ele pode tirar uma conta quando quiser.',
          'Arrependimento: em até 7 dias da compra, você pode desistir e receber o valor de volta (Código de Defesa do Consumidor, art. 49). Peça pelo e-mail de contato. Um pagamento estornado ou contestado encerra o acesso que ele liberou.',
          'Excluir a conta cancela antes a renovação no Mercado Pago, para que nada continue sendo cobrado.',
        ],
      },
      {
        title: 'Encerrar',
        paragraphs: [
          'Você pode excluir a conta quando quiser, em Perfil → Privacidade e dados. A exclusão apaga seus dados, conforme a Política de Privacidade.',
        ],
      },
      {
        title: 'Responsabilidade',
        paragraphs: [
          'Fazemos o possível para o serviço funcionar bem e com segurança, mas não garantimos que ele estará sempre disponível ou sem falhas. Nada nestes termos limita direitos que a lei garante a você como consumidor.',
        ],
      },
      {
        title: 'Mudanças e lei aplicável',
        paragraphs: [
          'Se mudarmos estes termos de forma importante, avisamos no app e pedimos um novo aceite. Valem as leis do Brasil.',
          `Dúvidas: fale conosco ${contact}.`,
        ],
      },
    ],
  },
};
