"""
O que se pode comprar e por quanto — a única fonte de preço. O app mostra estas ofertas e manda
só o `id` da escolhida; valor e prazo saem daqui (um app adulterado não muda o preço).

Os preços dos planos são os mesmos de apps/mobile/src/content/plans.ts (um teste confere).
Regras que não mudam: os fundamentos são grátis; plano nenhum vende XP, ranking ou certificado.
"""

from dataclasses import dataclass
from typing import Literal

PlanId = Literal["pro", "high", "max", "family"]
Kind = Literal["subscription", "payment"]
Method = Literal["card", "pix", "boleto"]

#: Preço por plano, em centavos: (mensal, anual).
PRICES: dict[str, tuple[int, int]] = {
    "pro": (1490, 14900),
    "high": (2490, 24900),
    "max": (3990, 39900),
    # Família: benefícios do Pro para o titular + até 4 contas (filhos, por exemplo).
    "family": (2990, 29900),
}
PLAN_NAMES = {"pro": "Pro", "high": "High", "max": "Max", "family": "Família"}
#: Ordem dos planos (o maior vale quando a conta tem mais de um). Família dá os benefícios do Pro.
RANK = {"free": 0, "pro": 1, "family": 1, "high": 2, "max": 3}
BENEFITS_OF = {"pro": "pro", "family": "pro", "high": "high", "max": "max"}
FAMILY_MAX_MEMBERS = 4
#: Plano escolar: por aluno (vaga) por mês, em centavos. A escola paga por link ou boleto/transferência.
SCHOOL_SEAT_MONTHLY_CENTS = 490


@dataclass(frozen=True)
class Offer:
    id: str
    plan: str
    kind: Kind
    months: int
    amount_cents: int
    methods: tuple[Method, ...]
    label: str

    @property
    def title(self) -> str:
        return f"Kivo Lab {PLAN_NAMES[self.plan]} · {self.label}"


def _offers() -> dict[str, Offer]:
    out: dict[str, Offer] = {}
    for plan, (monthly, annual) in PRICES.items():
        for offer in (
            # Mensal que renova sozinho: autorização no cartão (o Mercado Pago cobra todo mês).
            Offer(f"{plan}-mensal", plan, "subscription", 1, monthly, ("card",), "mensal"),
            # Anual: pagamento único (Pix, cartão em até 12x ou boleto), 12 meses.
            Offer(f"{plan}-anual", plan, "payment", 12, annual, ("pix", "card", "boleto"), "anual"),
            # Avulso no Pix, sem renovação.
            Offer(f"{plan}-pix-1m", plan, "payment", 1, monthly, ("pix",), "1 mês no Pix"),
            Offer(f"{plan}-pix-3m", plan, "payment", 3, monthly * 3, ("pix",), "3 meses no Pix"),
        ):
            out[offer.id] = offer
    return out


OFFERS = _offers()
