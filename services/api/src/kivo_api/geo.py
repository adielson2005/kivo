"""
De onde a pessoa é — para decidir se o CPF é obrigatório.

O CPF só existe no Brasil. Quem está fora não tem como informar um, então não deve ser
obrigado. Mas não dá para confiar no que o aparelho diz: um brasileiro poderia usar VPN para
parecer de fora e escapar da verificação. Por isso o servidor decide, cruzando três sinais que
o cliente não controla todos ao mesmo tempo:

1. o país do IP, anotado na borda (a Vercel manda `x-vercel-ip-country`; a Cloudflare,
   `cf-ipcountry`) — uma VPN muda isto;
2. o fuso horário do aparelho (o app envia no cadastro) — quase sempre `America/Sao_Paulo`
   para quem está no Brasil, e a VPN não mexe nisso;
3. o idioma do aparelho (`pt-BR`) — idem.

**Qualquer** sinal de Brasil exige o CPF. Só isenta quem tem um país de fora no IP **e** nenhum
sinal de Brasil no fuso ou no idioma. Assim, o brasileiro de VPN continua pego: o celular dele
segue em português e no fuso de Brasília. Isto não é à prova de tudo (quem troca IP, idioma e
fuso ao mesmo tempo passa), mas é o teto do que dá para fazer sem pedir documento de todo
mundo — e esse caso raro cai no pedido de isenção revisado pela equipe (ver routers/me.py).
"""

from fastapi import Request

#: Fusos horários do Brasil (IANA atuais e os nomes antigos "Brazil/*").
BRAZIL_TIMEZONES = frozenset(
    {
        "America/Sao_Paulo",
        "America/Bahia",
        "America/Fortaleza",
        "America/Recife",
        "America/Maceio",
        "America/Araguaina",
        "America/Belem",
        "America/Santarem",
        "America/Manaus",
        "America/Boa_Vista",
        "America/Porto_Velho",
        "America/Rio_Branco",
        "America/Eirunepe",
        "America/Cuiaba",
        "America/Campo_Grande",
        "America/Noronha",
        "Brazil/East",
        "Brazil/West",
        "Brazil/Acre",
        "Brazil/DeNoronha",
    }
)

BRAZIL = "BR"
#: Cabeçalhos de país da borda, em ordem de preferência.
_COUNTRY_HEADERS = ("x-vercel-ip-country", "cf-ipcountry", "x-country-code")
#: Valores que a borda usa para "não sei" (Tor, reservado): não contam como país.
_UNKNOWN_COUNTRY = frozenset({"", "XX", "T1", "ZZ"})


def edge_country(request: Request) -> str | None:
    """
    O país (ISO-3166-1 alfa-2, maiúsculo) que a borda viu no IP de quem chama, ou None quando
    não há essa informação (API exposta direto, provedor sem geolocalização) ou é "não sei".
    """
    for header in _COUNTRY_HEADERS:
        value = (request.headers.get(header) or "").strip().upper()
        if len(value) == 2 and value.isalpha() and value not in _UNKNOWN_COUNTRY:
            return value
    return None


def is_brazil_timezone(timezone: str | None) -> bool:
    return timezone is not None and timezone.strip() in BRAZIL_TIMEZONES


def _tags(value: str | None) -> list[str]:
    """Tags de idioma de um locale ou de um Accept-Language, em minúsculo, sem peso (`;q=`)."""
    if not value:
        return []
    out: list[str] = []
    for part in value.replace("_", "-").split(","):
        tag = part.split(";", 1)[0].strip().lower()
        if tag:
            out.append(tag)
    return out


def has_brazil_locale(locale: str | None, accept_language: str | None = None) -> bool:
    """
    Verdadeiro quando o idioma declarado é o português do Brasil (`pt-BR`). O `pt` sozinho ou o
    `pt-PT` (Portugal) não contam: só o `pt-br` explícito é sinal de Brasil.
    """
    return "pt-br" in _tags(locale) or "pt-br" in _tags(accept_language)


def brazil_signals(
    request: Request, timezone: str | None = None, locale: str | None = None
) -> dict[str, bool]:
    """Os três sinais de Brasil, para gravar na auditoria e explicar a decisão."""
    return {
        "ip": edge_country(request) == BRAZIL,
        "timezone": is_brazil_timezone(timezone),
        "locale": has_brazil_locale(locale, request.headers.get("accept-language")),
    }


def looks_brazilian(request: Request, timezone: str | None = None, locale: str | None = None) -> bool:
    """Qualquer sinal de Brasil já pede o CPF."""
    return any(brazil_signals(request, timezone, locale).values())


def can_exempt(request: Request, timezone: str | None = None, locale: str | None = None) -> bool:
    """
    Pode dispensar o CPF: o IP é de um país de fora conhecido **e** não há nenhum sinal de
    Brasil. Sem país no IP (borda não informou), não isenta — fica o pedido revisado à mão.
    """
    country = edge_country(request)
    return country is not None and country != BRAZIL and not looks_brazilian(request, timezone, locale)


def country_guess(request: Request, timezone: str | None = None, locale: str | None = None) -> str | None:
    """Melhor palpite do país da conta: BR se houver sinal de Brasil, senão o país do IP."""
    if looks_brazilian(request, timezone, locale):
        return BRAZIL
    return edge_country(request)
