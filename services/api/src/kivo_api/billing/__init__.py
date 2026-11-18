"""
Planos pagos com o Mercado Pago.

- offers.py: o que se pode comprar e por quanto (a ÚNICA fonte de preço; o app só escolhe a oferta).
- mercadopago.py: cliente HTTP da API do Mercado Pago e a conferência da assinatura dos avisos.
- service.py: o que cada aviso confirmado muda (assinatura, prazo, escola) e qual plano a conta tem.

Segurança (docs/pagamentos.md):
- dados de cartão nunca passam por aqui: o pagamento acontece no checkout do Mercado Pago;
- todo aviso tem a assinatura (HMAC) conferida e, mesmo assim, o pagamento é buscado de novo na
  API do Mercado Pago: valor, moeda e referência precisam bater com o que foi cobrado;
- um pagamento só vale uma vez (id único) e um aviso repetido não muda nada;
- sem credenciais, nada é cobrado nem fingido: as rotas respondem 503.
"""
