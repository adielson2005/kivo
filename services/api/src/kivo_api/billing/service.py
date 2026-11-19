"""
Regras dos planos pagos: criar a compra, aplicar o que o Mercado Pago confirmou e dizer qual
plano cada conta tem agora (própria, família ou escola).

Tudo o que muda acesso vem de dados buscados na API do Mercado Pago com o token do servidor —
nunca do corpo do aviso nem do app.
"""

import calendar
import logging
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..catalog import audit
from ..config import Settings
from ..db import as_utc, utcnow
from ..models import BillingCheckout, FamilyMember, Organization, OrgMember, Payment, Subscription, User
from .mercadopago import MercadoPago
from .offers import BENEFITS_OF, OFFERS, PLAN_NAMES, RANK, SCHOOL_SEAT_MONTHLY_CENTS, Offer

logger = logging.getLogger("kivo.billing")

#: Dias de tolerância depois da data de cobrança do mensal (o cartão às vezes demora a passar).
GRACE_DAYS = 3
#: Uma compra iniciada e não paga expira (o link de Pix também).
CHECKOUT_TTL = timedelta(hours=24)
#: Tipos de pagamento do Mercado Pago por forma aceita na oferta.
PAYMENT_TYPES = {
    "card": ("credit_card", "debit_card", "prepaid_card"),
    "pix": ("bank_transfer",),
    "boleto": ("ticket",),
}
ALL_TYPES = ("credit_card", "debit_card", "prepaid_card", "bank_transfer", "ticket", "atm")


def add_months(moment: datetime, months: int) -> datetime:
    """Mesmo dia `months` meses depois (ou o último dia do mês, se não existir)."""
    month = moment.month - 1 + months
    year = moment.year + month // 12
    month = month % 12 + 1
    day = min(moment.day, calendar.monthrange(year, month)[1])
    return moment.replace(year=year, month=month, day=day)


def cents(value: Any) -> int | None:
    try:
        return round(float(value) * 100)
    except (TypeError, ValueError):
        return None


def parse_time(value: Any) -> datetime | None:
    if not isinstance(value, str) or not value:
        return None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=UTC)


def _uuid(value: Any) -> uuid.UUID | None:
    try:
        return uuid.UUID(str(value))
    except (TypeError, ValueError):
        return None


# ── Criar a compra ─────────────────────────────────────────────────────────


def preference_body(
    settings: Settings, checkout: BillingCheckout, offer_title: str, offer_id: str, methods: tuple[str, ...]
) -> dict[str, Any]:
    allowed = {t for m in methods for t in PAYMENT_TYPES[m]}
    back = f"{settings.app_url}/plans?pagamento={checkout.id}"
    expires = utcnow() + CHECKOUT_TTL
    return {
        "items": [
            {
                "id": offer_id,
                "title": offer_title,
                "quantity": 1,
                "unit_price": checkout.amount_cents / 100,
                "currency_id": "BRL",
            }
        ],
        "external_reference": str(checkout.id),
        "back_urls": {"success": back, "pending": back, "failure": back},
        "auto_return": "approved",
        "statement_descriptor": "KIVOLAB",
        "binary_mode": False,
        "payment_methods": {
            "excluded_payment_types": [{"id": t} for t in ALL_TYPES if t not in allowed],
            "installments": 12 if "card" in methods else 1,
        },
        "expires": True,
        "expiration_date_to": expires.isoformat(timespec="milliseconds"),
    }


async def start_checkout(
    mp: MercadoPago, settings: Settings, session: AsyncSession, user: User, offer: Offer
) -> str:
    """Cria a compra (preço do servidor) e devolve o endereço do checkout do Mercado Pago."""
    checkout = BillingCheckout(
        user_id=user.id,
        offer_id=offer.id,
        kind=offer.kind,
        amount_cents=offer.amount_cents,
        months=offer.months,
    )
    session.add(checkout)
    await session.flush()
    key = f"kivo-{checkout.id}"
    if offer.kind == "subscription":
        data = await mp.create_preapproval(
            {
                "reason": offer.title,
                "external_reference": str(checkout.id),
                "payer_email": user.email,
                "auto_recurring": {
                    "frequency": 1,
                    "frequency_type": "months",
                    "transaction_amount": offer.amount_cents / 100,
                    "currency_id": "BRL",
                },
                "back_url": f"{settings.app_url}/plans?pagamento={checkout.id}",
                "status": "pending",
            },
            key,
        )
    else:
        data = await mp.create_preference(
            preference_body(settings, checkout, offer.title, offer.id, offer.methods), key
        )
    url = data.get("init_point")
    if not isinstance(url, str) or not url.startswith("https://"):
        raise ValueError("Mercado Pago não devolveu o endereço do checkout.")
    checkout.provider_id = str(data.get("id") or "") or None
    checkout.updated_at = utcnow()
    await session.commit()
    return url


async def start_org_checkout(
    mp: MercadoPago, settings: Settings, session: AsyncSession, org: Organization, months: int
) -> tuple[str, int]:
    """Link de pagamento para a escola (vagas x preço por aluno x meses). Enviado pela equipe."""
    amount = org.seats * SCHOOL_SEAT_MONTHLY_CENTS * months
    checkout = BillingCheckout(
        org_id=org.id, offer_id=f"escola-{months}m", kind="payment", amount_cents=amount, months=months
    )
    session.add(checkout)
    await session.flush()
    title = f"Kivo Lab · plano escolar · {org.seats} alunos · {months} meses"
    data = await mp.create_preference(
        preference_body(settings, checkout, title, checkout.offer_id, ("pix", "card", "boleto")),
        f"kivo-{checkout.id}",
    )
    url = data.get("init_point")
    if not isinstance(url, str) or not url.startswith("https://"):
        raise ValueError("Mercado Pago não devolveu o endereço do checkout.")
    checkout.provider_id = str(data.get("id") or "") or None
    return url, amount


# ── Avisos confirmados ─────────────────────────────────────────────────────


async def _prepaid(session: AsyncSession, user_id: uuid.UUID, plan: str) -> Subscription | None:
    return await session.scalar(
        select(Subscription).where(
            Subscription.user_id == user_id, Subscription.plan_id == plan, Subscription.mode == "prepaid"
        )
    )


async def handle_payment(mp: MercadoPago, session: AsyncSession, payment_id: str) -> str:
    data = await mp.get_payment(payment_id)
    checkout = await session.get(BillingCheckout, _uuid(data.get("external_reference")))
    if checkout is None:
        return "referencia_desconhecida"
    amount = cents(data.get("transaction_amount"))
    if data.get("currency_id") != "BRL" or (checkout.kind == "payment" and amount != checkout.amount_cents):
        audit(
            session,
            None,
            "billing.mismatch",
            "checkout",
            str(checkout.id),
            {"payment": str(payment_id), "amount": amount, "expected": checkout.amount_cents},
        )
        await session.commit()
        logger.warning("Pagamento %s com valor ou moeda diferente da compra %s.", payment_id, checkout.id)
        return "valor_diferente"
    status = str(data.get("status") or "unknown")
    payment = await session.scalar(select(Payment).where(Payment.provider_payment_id == str(payment_id)))
    if payment is None:
        payment = Payment(
            provider_payment_id=str(payment_id),
            checkout_id=checkout.id,
            user_id=checkout.user_id,
            org_id=checkout.org_id,
            amount_cents=amount or 0,
            status=status,
            method=str(data.get("payment_type_id") or "") or None,
        )
        session.add(payment)
    payment.status = status
    payment.updated_at = utcnow()
    now = utcnow()
    outcome = f"pagamento_{status}"
    if checkout.kind == "payment":
        if status == "approved" and not payment.applied:
            await _extend(session, checkout, checkout.months, now)
            payment.applied = True
            checkout.status = "paid"
            outcome = "aplicado"
        elif status in ("refunded", "charged_back", "cancelled") and payment.applied:
            await _extend(session, checkout, -checkout.months, now)
            payment.applied = False
            checkout.status = status
            audit(
                session,
                None,
                "billing.revoked",
                "checkout",
                str(checkout.id),
                {"payment": str(payment_id), "status": status},
            )
            outcome = "estornado"
    elif checkout.provider_id:
        # Cobrança do mensal: a assinatura (preapproval) diz até quando vale.
        await handle_preapproval(mp, session, checkout.provider_id)
    checkout.updated_at = now
    await session.commit()
    return outcome


FINAL = frozenset({"paid", "authorized", "refunded", "charged_back", "cancelled"})


async def reconcile(mp: MercadoPago, session: AsyncSession, checkout: BillingCheckout) -> None:
    """Confere a compra direto no Mercado Pago (o aviso pode atrasar ou não chegar).

    Usa as mesmas regras do aviso: o pagamento é buscado com o token do servidor e valor, moeda e
    referência precisam bater. Aplicar duas vezes não estende o prazo (`payments.applied`).
    """
    if checkout.status in FINAL:
        return
    if checkout.kind == "subscription":
        if checkout.provider_id:
            await handle_preapproval(mp, session, checkout.provider_id)
            await session.commit()
        return
    for item in await mp.search_payments(str(checkout.id)):
        if item.get("id") and str(item.get("external_reference")) == str(checkout.id):
            outcome = await handle_payment(mp, session, str(item["id"]))
            logger.warning("Compra conferida no Mercado Pago: %s -> %s.", checkout.offer_id, outcome)


async def _extend(session: AsyncSession, checkout: BillingCheckout, months: int, now: datetime) -> None:
    if checkout.org_id:
        org = await session.get(Organization, checkout.org_id)
        if org is not None:
            base = (
                max(now, as_utc(org.active_until))
                if org.active_until and months > 0
                else as_utc(org.active_until)
                if org.active_until
                else now
            )
            org.active_until = add_months(base, months)
        return
    offer = OFFERS.get(checkout.offer_id)
    if offer is None or checkout.user_id is None:
        return
    sub = await _prepaid(session, checkout.user_id, offer.plan)
    if sub is None:
        sub = Subscription(user_id=checkout.user_id, plan_id=offer.plan, mode="prepaid", status="active")
        session.add(sub)
    end = as_utc(sub.current_period_end) if sub.current_period_end else None
    base = max(now, end) if end and months > 0 else end or now
    sub.current_period_end = add_months(base, months)
    sub.status = "active" if as_utc(sub.current_period_end) > now else "expired"
    sub.updated_at = now


PREAPPROVAL_STATUS = {
    "authorized": "active",
    "paused": "past_due",
    "cancelled": "canceled",
    "pending": "pending",
}


async def handle_preapproval(mp: MercadoPago, session: AsyncSession, preapproval_id: str) -> str:
    data = await mp.get_preapproval(preapproval_id)
    checkout = await session.get(BillingCheckout, _uuid(data.get("external_reference")))
    if checkout is None or checkout.kind != "subscription" or checkout.user_id is None:
        return "referencia_desconhecida"
    recurring = data.get("auto_recurring") or {}
    if (
        recurring.get("currency_id") != "BRL"
        or cents(recurring.get("transaction_amount")) != checkout.amount_cents
    ):
        audit(
            session, None, "billing.mismatch", "checkout", str(checkout.id), {"preapproval": preapproval_id}
        )
        await session.commit()
        return "valor_diferente"
    offer = OFFERS.get(checkout.offer_id)
    if offer is None:
        return "oferta_desconhecida"
    now = utcnow()
    sub = await session.scalar(select(Subscription).where(Subscription.provider_ref == str(preapproval_id)))
    if sub is None:
        sub = Subscription(
            user_id=checkout.user_id, plan_id=offer.plan, mode="recurring", provider_ref=str(preapproval_id)
        )
        session.add(sub)
    status = PREAPPROVAL_STATUS.get(str(data.get("status")), "pending")
    if status == "active":
        nxt = parse_time(data.get("next_payment_date"))
        sub.current_period_end = (nxt or add_months(now, 1)) + timedelta(days=GRACE_DAYS)
    if status == "canceled" and sub.canceled_at is None:
        sub.canceled_at = now
    sub.status = status
    sub.updated_at = now
    checkout.provider_id = str(preapproval_id)
    checkout.status = str(data.get("status") or checkout.status)
    checkout.updated_at = now
    await session.commit()
    return f"assinatura_{status}"


async def handle_authorized_payment(mp: MercadoPago, session: AsyncSession, authorized_id: str) -> str:
    data = await mp.get_authorized_payment(authorized_id)
    preapproval_id = data.get("preapproval_id")
    payment = data.get("payment") or {}
    if payment.get("id") and preapproval_id:
        checkout = await session.scalar(
            select(BillingCheckout).where(BillingCheckout.provider_id == str(preapproval_id))
        )
        exists = await session.scalar(
            select(Payment).where(Payment.provider_payment_id == str(payment["id"]))
        )
        if checkout is not None and exists is None:
            session.add(
                Payment(
                    provider_payment_id=str(payment["id"]),
                    checkout_id=checkout.id,
                    user_id=checkout.user_id,
                    amount_cents=cents(data.get("transaction_amount")) or 0,
                    status=str(payment.get("status") or "unknown"),
                    method="credit_card",
                    applied=True,
                )
            )
    if not preapproval_id:
        return "sem_assinatura"
    return await handle_preapproval(mp, session, str(preapproval_id))


# ── Qual plano a conta tem ─────────────────────────────────────────────────


def _valid(sub: Subscription, now: datetime) -> bool:
    end = as_utc(sub.current_period_end) if sub.current_period_end else None
    return sub.status in ("active", "past_due", "canceled") and end is not None and end > now


def sub_out(sub: Subscription, now: datetime) -> dict[str, Any]:
    end = as_utc(sub.current_period_end) if sub.current_period_end else None
    return {
        "id": str(sub.id),
        "plan_id": sub.plan_id,
        "plan_name": PLAN_NAMES.get(sub.plan_id, sub.plan_id),
        "mode": sub.mode,
        "status": sub.status if sub.status != "canceled" or not end or end > now else "expired",
        "current_period_end": end.isoformat() if end else None,
        "renews": sub.mode == "recurring" and sub.status == "active",
        "canceled_at": as_utc(sub.canceled_at).isoformat() if sub.canceled_at else None,
    }


async def active_family_sub(session: AsyncSession, owner_id: uuid.UUID, now: datetime) -> Subscription | None:
    subs = (
        await session.scalars(
            select(Subscription).where(Subscription.user_id == owner_id, Subscription.plan_id == "family")
        )
    ).all()
    return next((s for s in subs if _valid(s, now)), None)


async def plan_of(session: AsyncSession, user: User, settings: Settings) -> dict[str, Any]:
    now = utcnow()
    best: tuple[int, str, str | None, datetime | None] = (0, "free", None, None)

    def consider(plan: str, source: str, until: datetime | None) -> None:
        nonlocal best
        benefit = BENEFITS_OF.get(plan, "free")
        if RANK[benefit] > best[0] or (
            RANK[benefit] == best[0] and best[0] > 0 and until and best[3] and until > best[3]
        ):
            best = (RANK[benefit], benefit, source, until)

    subs = (
        await session.scalars(
            select(Subscription).where(Subscription.user_id == user.id).order_by(Subscription.created_at)
        )
    ).all()
    for sub in subs:
        if _valid(sub, now):
            consider(sub.plan_id, "subscription", as_utc(sub.current_period_end))  # type: ignore[arg-type]

    family: dict[str, Any] | None = None
    member = await session.scalar(select(FamilyMember).where(FamilyMember.member_id == user.id))
    if member is not None:
        owner = await session.get(User, member.owner_id)
        owner_sub = await active_family_sub(session, member.owner_id, now)
        if owner_sub is not None:
            consider("family", "family", as_utc(owner_sub.current_period_end))  # type: ignore[arg-type]
        family = {
            "role": "member",
            "owner_name": owner.name if owner else "",
            "active": owner_sub is not None,
        }
    elif any(s.plan_id == "family" for s in subs):
        rows = (
            await session.execute(
                select(FamilyMember.member_id, User.name)
                .join(User, User.id == FamilyMember.member_id)
                .where(FamilyMember.owner_id == user.id)
            )
        ).all()
        family = {
            "role": "owner",
            "members": [{"id": str(r[0]), "name": r[1]} for r in rows],
            "max": 4,
            "active": await active_family_sub(session, user.id, now) is not None,
        }

    school: dict[str, Any] | None = None
    row = (
        (
            await session.execute(
                select(Organization)
                .join(OrgMember, OrgMember.org_id == Organization.id)
                .where(OrgMember.user_id == user.id)
            )
        )
        .scalars()
        .first()
    )
    if row is not None:
        until = as_utc(row.active_until) if row.active_until else None
        if until and until > now:
            consider(row.plan_id, "school", until)
        school = {
            "name": row.name,
            "until": until.isoformat() if until else None,
            "active": bool(until and until > now),
        }

    return {
        "plan": best[1],
        "plan_name": PLAN_NAMES.get(best[1], "Free"),
        "source": best[2],
        "until": best[3].isoformat() if best[3] else None,
        "subscriptions": [sub_out(s, now) for s in subs if s.status != "pending"],
        "family": family,
        "school": school,
        "billing_enabled": settings.billing_enabled,
    }
