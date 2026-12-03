"""Classificação de país (geo.py): quem é de fora x brasileiro de VPN. Funções puras."""

from starlette.requests import Request

from kivo_api import geo


def req(**headers: str) -> Request:
    raw = [(k.lower().encode(), v.encode()) for k, v in headers.items()]
    return Request(
        {
            "type": "http",
            "method": "GET",
            "path": "/",
            "query_string": b"",
            "headers": raw,
            "client": ("1.2.3.4", 0),
        }
    )


def test_edge_country_reads_vercel_then_cloudflare() -> None:
    assert geo.edge_country(req(**{"x-vercel-ip-country": "us"})) == "US"
    assert geo.edge_country(req(**{"cf-ipcountry": "PT"})) == "PT"
    assert geo.edge_country(req()) is None
    # "não sei" da borda (Tor, reservado, inválido) não vira país.
    assert geo.edge_country(req(**{"x-vercel-ip-country": "XX"})) is None
    assert geo.edge_country(req(**{"cf-ipcountry": "T1"})) is None
    assert geo.edge_country(req(**{"x-vercel-ip-country": "brasil"})) is None


def test_brazil_timezone() -> None:
    assert geo.is_brazil_timezone("America/Sao_Paulo")
    assert geo.is_brazil_timezone("America/Manaus")
    assert not geo.is_brazil_timezone("America/New_York")
    assert not geo.is_brazil_timezone("Europe/Lisbon")
    assert not geo.is_brazil_timezone(None)


def test_brazil_locale_only_pt_br() -> None:
    assert geo.has_brazil_locale("pt-BR")
    assert geo.has_brazil_locale("pt_BR")  # underscore também
    assert not geo.has_brazil_locale("pt-PT")  # Portugal não conta
    assert not geo.has_brazil_locale("pt")  # genérico não conta
    assert not geo.has_brazil_locale("en-US")
    # Também olha o Accept-Language (com pesos).
    assert geo.has_brazil_locale(None, "en-US,pt-BR;q=0.8")
    assert not geo.has_brazil_locale(None, "en-US,pt-PT;q=0.8")


def test_vpn_brazilian_is_caught_by_timezone_or_locale() -> None:
    # IP nos EUA (VPN), mas o aparelho está no fuso/idioma do Brasil: continua "do Brasil".
    r = req(**{"x-vercel-ip-country": "US"})
    assert geo.looks_brazilian(r, timezone="America/Sao_Paulo")
    assert geo.looks_brazilian(r, locale="pt-BR")
    assert not geo.can_exempt(r, timezone="America/Sao_Paulo")
    assert geo.country_guess(r, timezone="America/Sao_Paulo") == "BR"


def test_real_foreigner_is_exempt() -> None:
    r = req(**{"x-vercel-ip-country": "US"})
    assert not geo.looks_brazilian(r, timezone="America/New_York", locale="en-US")
    assert geo.can_exempt(r, timezone="America/New_York", locale="en-US")
    assert geo.country_guess(r, timezone="America/New_York", locale="en-US") == "US"


def test_brazil_ip_always_requires_document() -> None:
    r = req(**{"x-vercel-ip-country": "BR"})
    assert geo.looks_brazilian(r, timezone="America/New_York", locale="en-US")
    assert not geo.can_exempt(r, timezone="America/New_York", locale="en-US")


def test_unknown_country_does_not_exempt() -> None:
    # Sem país na borda (API direta, provedor sem geo): não isenta (cai no pedido à equipe).
    r = req()
    assert not geo.can_exempt(r, timezone="America/New_York", locale="en-US")
    assert geo.country_guess(r, timezone="America/New_York", locale="en-US") is None
