import type { LinkLevel } from '@/domain/games/natal/golpe';

/**
 * Promoção ou Golpe?: lojas e empresas fictícias. O dono do link é o nome logo antes do
 * final (.com.br, .com…).
 */
export const golpeLevels: LinkLevel[] = [
  {
    id: 'dono-do-link',
    title: 'O dono do link',
    xp: 20,
    concept: 'Reconhecer golpes',
    conceptId: 'golpes',
    story:
      'No fim do ano chovem "promoções de Natal". Antes de clicar, descubra quem é o dono do link: é o nome logo antes do final (.com.br, .com, .shop…). Toque nesse pedaço do endereço e depois decida se é a loja de verdade.',
    success: 'O começo do endereço qualquer um inventa. Quem manda no link é o nome colado no final.',
    cases: [
      {
        id: 'tv-barata',
        channel: 'sms',
        from: 'LOJASPINHEIRO',
        message: 'Natal Pinheiro: TV com 90% de desconto só hoje! Corra:',
        url: 'https://lojaspinheiro.com.br.natal-ofertas.shop/tv',
        official: 'lojaspinheiro.com.br',
        hint: 'Leia o endereço de trás para frente: termina em .shop. Qual nome vem logo antes?',
        explanation:
          'O dono é natal-ofertas.shop. "lojaspinheiro.com.br" no começo é enfeite para enganar. E 90% de desconto só hoje é pressa de golpista.',
      },
      {
        id: 'campanha',
        channel: 'email',
        from: 'ofertas@lojaspinheiro.com.br',
        message: 'Nossa campanha de Natal começou. Veja os brinquedos em oferta:',
        url: 'https://ofertas.lojaspinheiro.com.br/natal',
        official: 'lojaspinheiro.com.br',
        hint: 'O que vem antes do dono (ofertas.) é só uma parte do site dele.',
        explanation:
          'O dono é lojaspinheiro.com.br, o site oficial. "ofertas." é só uma seção do site. Mesmo assim, desconfie de preço bom demais.',
      },
      {
        id: 'vale',
        channel: 'whatsapp',
        from: 'Brinquedos Cometa',
        message: 'Ganhe um vale de R$ 500 respondendo à pesquisa de Natal:',
        url: 'http://brinquedoscometa-natal.com/vale',
        official: 'brinquedoscometa.com',
        hint: 'Um hífen faz outro nome. brinquedoscometa-natal é igual a brinquedoscometa?',
        explanation:
          'O dono é brinquedoscometa-natal.com, um site parecido mas diferente do oficial. Prêmio por pesquisa é golpe clássico.',
      },
    ],
  },
  {
    id: 'pegadinhas',
    title: 'Pegadinhas de fim de ano',
    xp: 25,
    concept: 'Reconhecer golpes',
    conceptId: 'golpes',
    story: 'Os golpistas capricharam: endereços compridos, nomes de bancos e de entregas. A regra continua a mesma: ache o dono do link.',
    success: 'Na dúvida, não clique: abra o app ou digite o endereço oficial você mesmo.',
    cases: [
      {
        id: 'taxa',
        channel: 'sms',
        from: '29110',
        message: 'Entregas Polo: sua encomenda de Natal está parada. Pague a taxa de R$ 4,90:',
        url: 'https://entregaspolo.com.br-rastreio.top/pagar',
        official: 'entregaspolo.com.br',
        hint: 'O endereço termina em .top. O ".com.br" aparece antes, grudado num hífen.',
        explanation:
          'O dono é br-rastreio.top. O "entregaspolo.com" no começo é só parte do endereço deles. Taxinha para liberar encomenda é golpe comum no Natal.',
      },
      {
        id: 'ceia',
        channel: 'anuncio',
        from: 'Mercado Estrela',
        message: 'Ceia de Natal com frete grátis para todo o Brasil.',
        url: 'https://www.mercadoestrela.com.br/ceia',
        official: 'mercadoestrela.com.br',
        hint: 'www. é só o começo de muitos sites. O que vem antes de .com.br?',
        explanation: 'O dono é mercadoestrela.com.br, o site oficial do mercado.',
      },
      {
        id: 'decimo-terceiro',
        channel: 'email',
        from: 'Banco Aurora <aviso@bancoaurora-seguro.com>',
        message: 'Confirme seus dados para liberar o 13º salário antes do Natal:',
        url: 'https://bancoaurora.seguranca-natal.com/login',
        official: 'bancoaurora.com.br',
        hint: 'O endereço termina em .com. Qual nome vem logo antes?',
        explanation: 'O dono é seguranca-natal.com. "bancoaurora." no começo é enfeite. Banco não pede seus dados por e-mail.',
      },
      {
        id: 'fatura',
        channel: 'sms',
        from: 'Banco Aurora',
        message: 'Sua fatura de dezembro já está no app. Para ver pelo site:',
        url: 'https://app.bancoaurora.com.br/fatura',
        official: 'bancoaurora.com.br',
        hint: 'app. é uma parte do site. Quem é o dono?',
        explanation: 'O dono é bancoaurora.com.br, o oficial. Ainda assim, o mais seguro é abrir o app do banco por conta própria.',
      },
    ],
  },
];
