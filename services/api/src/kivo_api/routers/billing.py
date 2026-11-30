"""
Planos pagos: ofertas, compra (checkout do Mercado Pago), cancelamento, avisos (webhook),
plano família e plano escolar. Ver billing/ e docs/pagamentos.md.
"""

import hashlib
import hmac
import logging
import secrets
import uuid
from datetime import timedelta
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import func, select

from ..billing import service
from ..billing.mercadopago import MercadoPago, MercadoPagoError, verify_signature
from ..billing.offers import FAMILY_MAX_MEMBERS, OFFERS, PLAN_NAMES, SCHOOL_SEAT_MONTHLY_CENTS
from ..catalog import audit
from ..db import as_utc, utcnow
from ..deps import CurrentUser, SessionDep, client_ip, require, too_many_attempts
from ..models import (
    BillingCheckout,
    FamilyInvite,
    FamilyMember,
    Organization,
    OrgMember,
    OrgRequest,
    Payment,
    Subscription,
    User,
    WebhookEvent,
)
from ..permissions import Perm
from ..validation import email_error, normalize_email

router = APIRouter(tags=["planos"])
logger = logging.getLogger("kivo.billing")

CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"  # sem 0/O, 1/I: fácil de ditar
INVITE_TTL = timedelta(days=7)
DISABLED = "Os planos pagos ainda não estão ativos. Nada foi cobrado."
ADULTS_ONLY = (
    "Assinaturas são feitas por maiores de 18 anos. Peça a um responsável: "
    "no plano Família, ele assina e adiciona a sua conta."
)


PAID_PLANS_CLOSED = "Os planos pagos estão fechados por enquanto."


def signature_variant(
    secret: str, signature: str | None, request_id: str | None, query_id: str | None, body_id: str
) -> str:
    """Só para o log de diagnóstico: qual variação do texto assinado bateria (nenhuma é aceita)."""
    parts = dict(p.strip().split("=", 1) for p in (signature or "").split(",") if "=" in p)
    ts, v1 = parts.get("ts", ""), parts.get("v1", "")
    candidates = {
        "sem request-id": f"id:{query_id};ts:{ts};",
        "sem id": f"request-id:{request_id};ts:{ts};",
        "só ts": f"ts:{ts};",
        "id do corpo": f"id:{body_id};request-id:{request_id};ts:{ts};",
        "sem ; final": f"id:{query_id};request-id:{request_id};ts:{ts}",
    }
    for name, manifest in candidates.items():
        digest = hmac.new(secret.encode(), manifest.encode(), hashlib.sha256).hexdigest()
        if hmac.compare_digest(digest, v1):
            return name
    return "nenhum (o segredo não confere)"


def mp_of(request: Request) -> MercadoPago:
    mp: MercadoPago | None = request.app.state.mercadopago
    if mp is None or not request.app.state.settings.billing_enabled:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, detail={"message": DISABLED})
    return mp


MP = Annotated[MercadoPago, Depends(mp_of)]


def provider_down(error: MercadoPagoError) -> HTTPException:
    return HTTPException(
        status.HTTP_502_BAD_GATEWAY,
        detail={
            "message": "O Mercado Pago não respondeu agora. Nada foi cobrado; tente de novo em instantes."
        },
    )


def new_code(size: int) -> str:
    raw = "".join(secrets.choice(CODE_ALPHABET) for _ in range(size))
    return f"{raw[: size // 2]}-{raw[size // 2 :]}"


def code_hash(code: str) -> str:
    return hashlib.sha256(code.strip().upper().replace("-", "").replace(" ", "").encode()).hexdigest()


def limited(request: Request, limiter_name: str, key: str) -> None:
    limiter = getattr(request.app.state, limiter_name)
    if (wait := limiter.retry_after(key)) is not None:
        raise too_many_attempts(wait)
    limiter.fail(key)  # conta a tentativa (o limite é por janela)


# ── Ofertas e plano da conta ───────────────────────────────────────────────


@router.get("/billing/offers")
async def list_offers(request: Request) -> dict[str, Any]:
    """As ofertas com o preço do servidor (o app mostra estas, não as dele)."""
    return {
        "enabled": request.app.state.settings.billing_enabled and request.app.state.settings.paid_plans_open,
        "offers": [
            {
                "id": o.id,
                "plan": o.plan,
                "plan_name": PLAN_NAMES[o.plan],
                "kind": o.kind,
                "months": o.months,
                "amount_cents": o.amount_cents,
                "methods": list(o.methods),
                "label": o.label,
            }
            for o in OFFERS.values()
        ],
        "family_max_members": FAMILY_MAX_MEMBERS,
        "school_seat_monthly_cents": SCHOOL_SEAT_MONTHLY_CENTS,
    }


@router.get("/me/plan")
async def my_plan(request: Request, user: CurrentUser, session: SessionDep) -> dict[str, Any]:
    return await service.plan_of(session, user, request.app.state.settings)


class CheckoutIn(BaseModel):
    offer_id: str = Field(min_length=3, max_length=32)


@router.post("/billing/checkout")
async def checkout(
    body: CheckoutIn, request: Request, user: CurrentUser, session: SessionDep, mp: MP
) -> dict[str, Any]:
    """Inicia a compra de uma oferta. Devolve o endereço do checkout do Mercado Pago."""
    if not request.app.state.settings.paid_plans_open:
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail={"message": PAID_PLANS_CLOSED})
    offer = OFFERS.get(body.offer_id)
    if offer is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Oferta não encontrada."})
    if user.age_group != "adults":
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail={"message": ADULTS_ONLY})
    limited(request, "checkout_limiter", str(user.id))
    if offer.kind == "subscription":
        running = await session.scalar(
            select(Subscription).where(
                Subscription.user_id == user.id,
                Subscription.mode == "recurring",
                Subscription.status.in_(("active", "past_due")),
            )
        )
        if running is not None:
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                detail={
                    "message": f"Você já tem o {PLAN_NAMES[running.plan_id]} mensal. "
                    "Para trocar, cancele o atual primeiro."
                },
            )
    try:
        url = await service.start_checkout(mp, request.app.state.settings, session, user, offer)
    except MercadoPagoError as error:
        await session.rollback()
        logger.warning("Compra não iniciada (%s): Mercado Pago respondeu %s.", offer.id, error.status)
        raise provider_down(error) from error
    logger.warning("Compra iniciada: %s.", offer.id)
    return {"url": url}


@router.get("/billing/checkout/{checkout_id}")
async def checkout_status(
    checkout_id: uuid.UUID, request: Request, user: CurrentUser, session: SessionDep
) -> dict[str, Any]:
    """Situação de uma compra da própria conta (o app consulta ao voltar do checkout).

    Se o aviso do Mercado Pago ainda não chegou, o servidor confere direto no Mercado Pago.
    """
    item = await session.get(BillingCheckout, checkout_id)
    if item is None or item.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Compra não encontrada."})
    mp: MercadoPago | None = request.app.state.mercadopago
    if mp is not None and item.status not in service.FINAL:
        try:
            await service.reconcile(mp, session, item)
        except MercadoPagoError as error:
            await session.rollback()
            logger.warning("Conferência da compra: Mercado Pago respondeu %s.", error.status)
        await session.refresh(item)
    return {"id": str(item.id), "offer_id": item.offer_id, "status": item.status}


class CancelIn(BaseModel):
    subscription_id: uuid.UUID


@router.post("/billing/cancel")
async def cancel(
    body: CancelIn, request: Request, user: CurrentUser, session: SessionDep, mp: MP
) -> dict[str, Any]:
    """Cancela a renovação do mensal. O acesso continua até o fim do período já pago."""
    sub = await session.get(Subscription, body.subscription_id)
    if sub is None or sub.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Assinatura não encontrada."})
    if sub.mode != "recurring" or sub.status not in ("active", "past_due", "pending"):
        raise HTTPException(
            status.HTTP_409_CONFLICT, detail={"message": "Esta assinatura não renova: não há o que cancelar."}
        )
    try:
        await mp.cancel_preapproval(str(sub.provider_ref))
    except MercadoPagoError as error:
        raise provider_down(error) from error
    sub.status = "canceled"
    sub.canceled_at = utcnow()
    sub.updated_at = utcnow()
    audit(session, user, "billing.cancel", "subscription", str(sub.id), {"plan": sub.plan_id})
    await session.commit()
    return service.sub_out(sub, utcnow())


# ── Avisos do Mercado Pago ─────────────────────────────────────────────────


@router.post("/billing/webhook", include_in_schema=False)
async def webhook(request: Request, session: SessionDep) -> Response:
    """
    Aviso do Mercado Pago. Só vale com a assinatura certa; mesmo assim, o recurso é buscado de
    novo na API do Mercado Pago (o corpo do aviso não é confiável). Avisos repetidos não mudam nada.
    """
    settings = request.app.state.settings
    mp: MercadoPago | None = request.app.state.mercadopago
    if mp is None or not settings.billing_enabled or settings.mercadopago_webhook_secret is None:
        return Response(status_code=status.HTTP_503_SERVICE_UNAVAILABLE)
    limited(request, "webhook_limiter", client_ip(request))
    params = request.query_params
    try:
        body = await request.json()
    except ValueError:
        body = {}
    body_id = str((body.get("data") or {}).get("id") or "") if isinstance(body, dict) else ""
    query_id = params.get("data.id") or params.get("id")
    # O Mercado Pago assina o data.id da URL; sem ele na URL, vale o do corpo.
    data_id = query_id or body_id or None
    request_id = request.headers.get("x-request-id")
    secret = settings.mercadopago_webhook_secret.get_secret_value().strip()
    signature = request.headers.get("x-signature")
    if not verify_signature(secret, signature, request_id, data_id):
        # Diagnóstico sem segredo: só o que chegou (sim/não) e qual formato bateria, nunca valores.
        logger.warning(
            "Aviso do Mercado Pago recusado: assinatura=%s ts/v1=%s request-id=%s id na URL=%s no corpo=%s"
            " formato que bateria=%s",
            bool(signature),
            bool(signature and "ts=" in signature and "v1=" in signature),
            bool(request_id),
            bool(query_id),
            bool(body_id),
            signature_variant(secret, signature, request_id, query_id, body_id),
        )
        return Response(status_code=status.HTTP_401_UNAUTHORIZED)
    topic = str(
        params.get("type")
        or params.get("topic")
        or (body.get("type") if isinstance(body, dict) else "")
        or ""
    )
    if not data_id or not data_id.replace("-", "").isalnum() or len(data_id) > 64:
        return Response(status_code=status.HTTP_200_OK)
    key = f"{topic}:{data_id}:{request_id or ''}"[:160]
    if await session.scalar(select(WebhookEvent.id).where(WebhookEvent.key == key)):
        return Response(status_code=status.HTTP_200_OK)
    handlers = {
        "payment": service.handle_payment,
        "subscription_preapproval": service.handle_preapproval,
        "subscription_authorized_payment": service.handle_authorized_payment,
    }
    handler = handlers.get(topic)
    try:
        outcome = await handler(mp, session, data_id) if handler else "ignorado"
    except MercadoPagoError as error:
        await session.rollback()
        logger.warning("Mercado Pago respondeu %s ao buscar o recurso de um aviso (%s).", error.status, topic)
        if error.status == status.HTTP_404_NOT_FOUND:
            # O Mercado Pago não conhece esse recurso (ex.: aviso simulado no painel): nada a fazer.
            outcome = "nao_encontrado"
        else:
            # Sem resposta do Mercado Pago agora: 500 faz o aviso vir de novo mais tarde.
            return Response(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)
    logger.warning("Aviso do Mercado Pago processado: %s -> %s.", topic or "?", outcome)
    session.add(WebhookEvent(key=key, topic=topic[:48], resource_id=data_id, outcome=outcome[:48]))
    await session.commit()
    return Response(status_code=status.HTTP_200_OK)


# ── Plano família ──────────────────────────────────────────────────────────


@router.post("/family/invites")
async def family_invite(request: Request, user: CurrentUser, session: SessionDep) -> dict[str, Any]:
    """O titular do plano Família gera um convite (uso único, 7 dias) para uma conta entrar."""
    if await service.active_family_sub(session, user.id, utcnow()) is None:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            detail={"message": "Só o titular de um plano Família ativo pode convidar."},
        )
    members = (
        await session.scalar(
            select(func.count()).select_from(FamilyMember).where(FamilyMember.owner_id == user.id)
        )
        or 0
    )
    if members >= FAMILY_MAX_MEMBERS:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            detail={"message": f"O plano Família já tem {FAMILY_MAX_MEMBERS} contas."},
        )
    limited(request, "invite_limiter", str(user.id))
    code = new_code(8)
    session.add(FamilyInvite(owner_id=user.id, code_hash=code_hash(code), expires_at=utcnow() + INVITE_TTL))
    await session.commit()
    return {"code": code, "expires_at": (utcnow() + INVITE_TTL).isoformat()}


class CodeIn(BaseModel):
    code: str = Field(min_length=6, max_length=16)


@router.post("/family/join")
async def family_join(
    body: CodeIn, request: Request, user: CurrentUser, session: SessionDep
) -> dict[str, Any]:
    """Entrar no plano Família de alguém com o código do convite."""
    limited(request, "code_limiter", f"{user.id}:{client_ip(request)}")
    invite = await session.scalar(select(FamilyInvite).where(FamilyInvite.code_hash == code_hash(body.code)))
    wrong = HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Código inválido ou vencido."})
    if (
        invite is None
        or invite.used_by is not None
        or as_utc(invite.expires_at) < utcnow()
        or invite.owner_id == user.id
    ):
        raise wrong
    if await session.scalar(select(FamilyMember.id).where(FamilyMember.member_id == user.id)):
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            detail={"message": "Sua conta já está num plano Família. Saia dele antes."},
        )
    if await service.active_family_sub(session, invite.owner_id, utcnow()) is None:
        raise wrong
    members = (
        await session.scalar(
            select(func.count()).select_from(FamilyMember).where(FamilyMember.owner_id == invite.owner_id)
        )
        or 0
    )
    if members >= FAMILY_MAX_MEMBERS:
        raise HTTPException(
            status.HTTP_409_CONFLICT, detail={"message": "Esse plano Família já está completo."}
        )
    invite.used_by = user.id
    session.add(FamilyMember(owner_id=invite.owner_id, member_id=user.id))
    await session.commit()
    return await service.plan_of(session, user, request.app.state.settings)


@router.delete("/family/members/{member_id}", status_code=status.HTTP_204_NO_CONTENT)
async def family_remove(member_id: uuid.UUID, user: CurrentUser, session: SessionDep) -> Response:
    row = await session.scalar(
        select(FamilyMember).where(FamilyMember.owner_id == user.id, FamilyMember.member_id == member_id)
    )
    if row is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND, detail={"message": "Essa conta não está no seu plano Família."}
        )
    await session.delete(row)
    await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/family/leave", status_code=status.HTTP_204_NO_CONTENT)
async def family_leave(user: CurrentUser, session: SessionDep) -> Response:
    row = await session.scalar(select(FamilyMember).where(FamilyMember.member_id == user.id))
    if row is not None:
        await session.delete(row)
        await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ── Plano escolar ──────────────────────────────────────────────────────────


@router.post("/school/join")
async def school_join(
    body: CodeIn, request: Request, user: CurrentUser, session: SessionDep
) -> dict[str, Any]:
    """Aluno entra nas vagas da escola com o código que a escola recebeu."""
    limited(request, "code_limiter", f"{user.id}:{client_ip(request)}")
    org = await session.scalar(
        select(Organization).where(Organization.join_code_hash == code_hash(body.code))
    )
    if org is None or not org.active_until or as_utc(org.active_until) < utcnow():
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Código inválido ou vencido."})
    if await session.scalar(select(OrgMember.id).where(OrgMember.user_id == user.id)):
        raise HTTPException(
            status.HTTP_409_CONFLICT, detail={"message": "Sua conta já está numa escola. Saia dela antes."}
        )
    used = (
        await session.scalar(select(func.count()).select_from(OrgMember).where(OrgMember.org_id == org.id))
        or 0
    )
    if used >= org.seats:
        raise HTTPException(
            status.HTTP_409_CONFLICT, detail={"message": "As vagas desta escola acabaram. Fale com a escola."}
        )
    session.add(OrgMember(org_id=org.id, user_id=user.id))
    await session.commit()
    return await service.plan_of(session, user, request.app.state.settings)


@router.post("/school/leave", status_code=status.HTTP_204_NO_CONTENT)
async def school_leave(user: CurrentUser, session: SessionDep) -> Response:
    row = await session.scalar(select(OrgMember).where(OrgMember.user_id == user.id))
    if row is not None:
        await session.delete(row)
        await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


def _email(value: str | None) -> str | None:
    if value is None:
        return None
    if error := email_error(value):
        raise ValueError(error)
    return normalize_email(value)


class SchoolRequestIn(BaseModel):
    institution: str = Field(min_length=2, max_length=120)
    contact_name: str = Field(min_length=2, max_length=80)
    contact_email: str = Field(max_length=254)
    city: str = Field(min_length=2, max_length=80)
    students: int = Field(ge=1, le=100_000)
    message: str | None = Field(default=None, max_length=600)

    _check_email = field_validator("contact_email")(_email)


@router.post("/school/requests", status_code=status.HTTP_201_CREATED)
async def school_request(
    body: SchoolRequestIn, request: Request, user: CurrentUser, session: SessionDep
) -> dict[str, str]:
    """Pedido de proposta do plano escolar (a equipe responde pelo e-mail informado)."""
    limited(request, "school_request_limiter", str(user.id))
    session.add(OrgRequest(user_id=user.id, **body.model_dump()))
    await session.commit()
    return {"message": "Pedido enviado. A equipe do Kivo Lab responde pelo e-mail informado."}


# ── Painel: assinaturas, pagamentos e escolas ──────────────────────────────

BillingReader = Annotated[User, Depends(require(Perm.BILLING_READ))]
BillingAdmin = Annotated[User, Depends(require(Perm.BILLING_MANAGE))]


@router.get("/admin/billing/payments")
async def admin_payments(_: BillingReader, session: SessionDep, limit: int = 100) -> list[dict[str, Any]]:
    rows = (
        await session.execute(
            select(Payment, User.email)
            .outerjoin(User, User.id == Payment.user_id)
            .order_by(Payment.created_at.desc())
            .limit(min(limit, 500))
        )
    ).all()
    return [
        {
            "id": str(p.id),
            "provider_payment_id": p.provider_payment_id,
            "email": email,
            "org_id": str(p.org_id) if p.org_id else None,
            "amount_cents": p.amount_cents,
            "status": p.status,
            "method": p.method,
            "created_at": as_utc(p.created_at).isoformat(),
        }
        for p, email in rows
    ]


@router.post("/admin/billing/payments/{payment_id}/refund")
async def admin_refund(
    payment_id: uuid.UUID, request: Request, admin: BillingAdmin, session: SessionDep, mp: MP
) -> dict[str, str]:
    """
    Reembolso (ex.: direito de arrependimento de 7 dias, CDC art. 49).
    O acesso sai quando o Mercado Pago confirmar.
    """
    payment = await session.get(Payment, payment_id)
    if payment is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Pagamento não encontrado."})
    try:
        await mp.refund(payment.provider_payment_id, f"kivo-refund-{payment.id}")
    except MercadoPagoError as error:
        raise provider_down(error) from error
    audit(
        session, admin, "billing.refund", "payment", str(payment.id), {"amount_cents": payment.amount_cents}
    )
    await session.commit()
    await service.handle_payment(mp, session, payment.provider_payment_id)
    return {"message": "Reembolso pedido ao Mercado Pago."}


class OrgIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    kind: str = Field(default="school", pattern="^(school|company)$")
    plan_id: str = Field(default="pro", pattern="^(pro|high|max)$")
    seats: int = Field(ge=1, le=100_000)
    contact_email: str | None = Field(default=None, max_length=254)

    _check_email = field_validator("contact_email")(_email)


def org_out(org: Organization, used: int = 0) -> dict[str, Any]:
    return {
        "id": str(org.id),
        "name": org.name,
        "kind": org.kind,
        "plan_id": org.plan_id,
        "seats": org.seats,
        "used": used,
        "active_until": as_utc(org.active_until).isoformat() if org.active_until else None,
        "contact_email": org.contact_email,
        "has_code": org.join_code_hash is not None,
    }


@router.get("/admin/orgs")
async def admin_orgs(_: BillingReader, session: SessionDep) -> list[dict[str, Any]]:
    rows = (
        await session.execute(
            select(Organization, func.count(OrgMember.id))
            .outerjoin(OrgMember, OrgMember.org_id == Organization.id)
            .group_by(Organization.id)
            .order_by(Organization.created_at.desc())
        )
    ).all()
    return [org_out(o, used) for o, used in rows]


@router.post("/admin/orgs", status_code=status.HTTP_201_CREATED)
async def admin_create_org(body: OrgIn, admin: BillingAdmin, session: SessionDep) -> dict[str, Any]:
    org = Organization(**body.model_dump())
    session.add(org)
    await session.flush()
    audit(
        session,
        admin,
        "org.create",
        "org",
        str(org.id),
        {"name": org.name, "seats": org.seats, "plan": org.plan_id},
    )
    await session.commit()
    return org_out(org)


@router.post("/admin/orgs/{org_id}/code")
async def admin_org_code(org_id: uuid.UUID, admin: BillingAdmin, session: SessionDep) -> dict[str, str]:
    """Novo código para os alunos (o anterior deixa de valer). Mostrado só agora: guarde."""
    org = await session.get(Organization, org_id)
    if org is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Escola não encontrada."})
    code = new_code(10)
    org.join_code_hash = code_hash(code)
    audit(session, admin, "org.code", "org", str(org.id))
    await session.commit()
    return {"code": code}


class OrgCheckoutIn(BaseModel):
    months: int = Field(ge=1, le=24)


@router.post("/admin/orgs/{org_id}/checkout")
async def admin_org_checkout(
    org_id: uuid.UUID, body: OrgCheckoutIn, request: Request, admin: BillingAdmin, session: SessionDep, mp: MP
) -> dict[str, Any]:
    """Link de pagamento (Pix, cartão ou boleto) para a escola. Vagas ativam com a confirmação do MP."""
    org = await session.get(Organization, org_id)
    if org is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Escola não encontrada."})
    try:
        url, amount = await service.start_org_checkout(
            mp, request.app.state.settings, session, org, body.months
        )
    except MercadoPagoError as error:
        await session.rollback()
        raise provider_down(error) from error
    audit(session, admin, "org.checkout", "org", str(org.id), {"months": body.months, "amount_cents": amount})
    await session.commit()
    return {"url": url, "amount_cents": amount}


class OrgActivateIn(BaseModel):
    months: int = Field(ge=1, le=36)
    note: str = Field(
        min_length=3,
        max_length=200,
        description="Como foi pago (ex.: transferência, nota de empenho nº ...).",
    )


@router.post("/admin/orgs/{org_id}/activate")
async def admin_org_activate(
    org_id: uuid.UUID, body: OrgActivateIn, admin: BillingAdmin, session: SessionDep
) -> dict[str, Any]:
    """Ativação manual (pagamento fora do Mercado Pago, como empenho de prefeitura). Fica na auditoria."""
    org = await session.get(Organization, org_id)
    if org is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Escola não encontrada."})
    now = utcnow()
    base = max(now, as_utc(org.active_until)) if org.active_until else now
    org.active_until = service.add_months(base, body.months)
    audit(session, admin, "org.activate", "org", str(org.id), {"months": body.months, "note": body.note})
    await session.commit()
    return org_out(org)


@router.get("/admin/org-requests")
async def admin_org_requests(_: BillingReader, session: SessionDep) -> list[dict[str, Any]]:
    rows = (await session.scalars(select(OrgRequest).order_by(OrgRequest.created_at.desc()).limit(200))).all()
    return [
        {
            "id": str(r.id),
            "institution": r.institution,
            "contact_name": r.contact_name,
            "contact_email": r.contact_email,
            "city": r.city,
            "students": r.students,
            "message": r.message,
            "status": r.status,
            "created_at": as_utc(r.created_at).isoformat(),
        }
        for r in rows
    ]


class OrgRequestStatusIn(BaseModel):
    status: str = Field(pattern="^(new|contacted|closed)$")


@router.patch("/admin/org-requests/{request_id}")
async def admin_org_request_status(
    request_id: uuid.UUID, body: OrgRequestStatusIn, admin: BillingAdmin, session: SessionDep
) -> dict[str, str]:
    """Marca o pedido como respondido (contacted) ou encerrado (closed). Fica na auditoria."""
    row = await session.get(OrgRequest, request_id)
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Pedido não encontrado."})
    if row.status != body.status:
        audit(
            session,
            admin,
            "org.request",
            "org_request",
            str(row.id),
            {"institution": row.institution, "from": row.status, "to": body.status},
        )
        row.status = body.status
        await session.commit()
    return {"id": str(row.id), "status": row.status}


@router.get("/admin/billing/subscriptions")
async def admin_subscriptions(
    _: BillingReader, session: SessionDep, limit: int = 200
) -> list[dict[str, Any]]:
    """Assinaturas (as mais novas primeiro), com o e-mail da conta e a situação de agora."""
    now = utcnow()
    rows = (
        await session.execute(
            select(Subscription, User.email)
            .outerjoin(User, User.id == Subscription.user_id)
            .order_by(Subscription.created_at.desc())
            .limit(min(max(limit, 1), 500))
        )
    ).all()
    return [
        {**service.sub_out(sub, now), "email": email, "created_at": as_utc(sub.created_at).isoformat()}
        for sub, email in rows
    ]
