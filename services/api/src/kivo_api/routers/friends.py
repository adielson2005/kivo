"""
Amigos, como numa rede social: achar alguém pelo @usuário ou pelo ID público, mandar pedido
de amizade, aceitar, recusar, cancelar, desfazer a amizade e bloquear.

Segurança (é um app de estudos com adolescentes):
- Só contas com CPF confirmado usam amigos — e só elas aparecem. Uma pessoa, uma conta:
  quem foi bloqueado não volta com outra conta para incomodar.
- Contas de crianças (até 12 anos) ficam de fora: não aparecem nem buscam.
- Ninguém vê e-mail, idade nem CPF de outra conta.
- Bloquear desfaz a amizade e os pedidos, e as duas contas somem uma para a outra.
- Limites: pedidos novos por dia, pedidos esperando resposta e amigos no total.
- Contas suspensas somem.
"""

import uuid
from collections.abc import Iterable
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import and_, delete, func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql.elements import ColumnElement

from ..db import utcnow
from ..deps import CurrentUser, SessionDep, SettingsDep, too_many_attempts
from ..models import Friendship, User, UserAvatar, UserBlock
from ..ratelimit import LoginLimiter
from ..schemas import (
    BlockedOut,
    FriendOut,
    FriendRequestIn,
    FriendRequestOut,
    FriendsOut,
    PublicProfileOut,
    PublicUserOut,
    Relation,
)
from ..validation import normalize_username

router = APIRouter(tags=["amigos"])

NOT_FOUND = "Não encontramos essa pessoa. Confira o @usuário ou o ID."
KIDS = {
    "code": "kids_no_friends",
    "message": "Contas de crianças não usam amigos (é para a segurança delas).",
}
NEEDS_DOCUMENT = {"code": "document_required", "message": "Confirme seu CPF para usar amigos."}
SEARCH_LIMIT = 20


async def social_user(user: CurrentUser) -> User:
    """Quem pode usar amigos: adolescente ou adulto com CPF confirmado (ou isento, se é de fora)."""
    if user.age_group == "kids":
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail=KIDS)
    if user.document_required:
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail=NEEDS_DOCUMENT)
    return user


SocialUser = Annotated[User, Depends(social_user)]


def pair(a: uuid.UUID, b: uuid.UUID) -> tuple[uuid.UUID, uuid.UUID]:
    return (a, b) if a < b else (b, a)


def avatar_url(user: User) -> str | None:
    return f"/api/v1/avatars/{user.avatar_version}" if user.avatar_version else None


def listed() -> ColumnElement[bool]:
    """Contas que podem aparecer para outras: com CPF, fora do grupo das crianças, não suspensas."""
    return and_(
        User.document_digest.is_not(None),
        or_(User.age_group.is_(None), User.age_group != "kids"),
        User.suspended_at.is_(None),
    )


def not_blocked(viewer: uuid.UUID) -> ColumnElement[bool]:
    """Nem quem pergunta bloqueou, nem foi bloqueado."""
    blocked_by_me = select(UserBlock.blocked_id).where(UserBlock.blocker_id == viewer)
    blocked_me = select(UserBlock.blocker_id).where(UserBlock.blocked_id == viewer)
    return and_(User.id.not_in(blocked_by_me), User.id.not_in(blocked_me))


async def find(session: AsyncSession, viewer: User, public_id: int) -> User:
    """A conta com esse ID, se ela pode aparecer para quem pergunta (senão, 404)."""
    if public_id == viewer.public_id:
        return viewer
    target = await session.scalar(
        select(User).where(User.public_id == public_id, listed(), not_blocked(viewer.id))
    )
    if target is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": NOT_FOUND})
    return target


async def link(session: AsyncSession, a: uuid.UUID, b: uuid.UUID) -> Friendship | None:
    low, high = pair(a, b)
    return await session.scalar(
        select(Friendship).where(Friendship.user_low == low, Friendship.user_high == high)
    )


def relation_of(viewer: uuid.UUID, target: uuid.UUID, row: Friendship | None) -> Relation:
    if viewer == target:
        return "self"
    if row is None:
        return "none"
    if row.status == "accepted":
        return "friend"
    return "outgoing" if row.requester_id == viewer else "incoming"


async def relations(
    session: AsyncSession, viewer: uuid.UUID, others: Iterable[uuid.UUID]
) -> dict[uuid.UUID, Friendship]:
    """As amizades/pedidos entre quem pergunta e cada uma das contas (por id da outra conta)."""
    ids = [o for o in others if o != viewer]
    if not ids:
        return {}
    rows = await session.scalars(
        select(Friendship).where(
            or_(
                and_(Friendship.user_low == viewer, Friendship.user_high.in_(ids)),
                and_(Friendship.user_high == viewer, Friendship.user_low.in_(ids)),
            )
        )
    )
    return {(r.user_high if r.user_low == viewer else r.user_low): r for r in rows}


def public(user: User, relation: Relation) -> PublicUserOut:
    return PublicUserOut(
        public_id=user.public_id,
        name=user.name,
        username=user.username,
        avatar_url=avatar_url(user),
        relation=relation,
    )


async def friend_ids(session: AsyncSession, user_id: uuid.UUID) -> set[uuid.UUID]:
    rows = await session.execute(
        select(Friendship.user_low, Friendship.user_high).where(
            Friendship.status == "accepted",
            or_(Friendship.user_low == user_id, Friendship.user_high == user_id),
        )
    )
    return {high if low == user_id else low for low, high in rows}


async def count_friends(session: AsyncSession, user_id: uuid.UUID) -> int:
    total = await session.scalar(
        select(func.count())
        .select_from(Friendship)
        .where(
            Friendship.status == "accepted",
            or_(Friendship.user_low == user_id, Friendship.user_high == user_id),
        )
    )
    return int(total or 0)


def parse_query(q: str) -> tuple[int | None, str]:
    """`#482 139 075`, `482.139.075` → ID; `@ana.dev` → começo do nome de usuário."""
    text = q.strip()
    digits = "".join(ch for ch in text if ch.isdigit())
    if digits and len(digits) == 9 and all(ch.isdigit() or ch in " .-#" for ch in text):
        return int(digits), ""
    return None, normalize_username(text)


def looked_up(request: Request, user: User) -> None:
    """
    Buscas e perfis abertos por conta, por hora: ninguém varre os IDs (9 dígitos aleatórios)
    para listar quem usa o app. Uma pessoa procurando amigos não chega perto do teto.
    """
    limiter: LoginLimiter = request.app.state.lookup_limiter
    key = str(user.id)
    if (wait := limiter.retry_after(key)) is not None:
        raise too_many_attempts(wait)
    limiter.fail(key)


@router.get("/users/search", response_model=list[PublicUserOut])
async def search(q: str, request: Request, user: SocialUser, session: SessionDep) -> list[PublicUserOut]:
    """Achar alguém pelo ID (9 números) ou pelo começo do @usuário (3 letras ou mais)."""
    looked_up(request, user)
    public_id, prefix = parse_query(q[:40])
    query = select(User).where(listed(), not_blocked(user.id), User.id != user.id)
    if public_id is not None:
        query = query.where(User.public_id == public_id)
    elif len(prefix) >= 3:
        query = query.where(User.username.startswith(prefix, autoescape=True)).order_by(
            func.length(User.username), User.username
        )
    else:
        return []
    found = list(await session.scalars(query.limit(SEARCH_LIMIT)))
    rows = await relations(session, user.id, (u.id for u in found))
    return [public(u, relation_of(user.id, u.id, rows.get(u.id))) for u in found]


@router.get("/users/{public_id}", response_model=PublicProfileOut)
async def profile(
    public_id: int, request: Request, user: SocialUser, session: SessionDep
) -> PublicProfileOut:
    """O perfil público: nome, @, foto, "sobre você", número de amigos e amigos em comum."""
    looked_up(request, user)
    target = await find(session, user, public_id)
    row = await link(session, user.id, target.id)
    theirs = await friend_ids(session, target.id)
    mine = await friend_ids(session, user.id) if target.id != user.id else set()
    return PublicProfileOut(
        **public(target, relation_of(user.id, target.id, row)).model_dump(),
        bio=target.bio,
        friends=len(theirs),
        mutual=len(theirs & mine),
        friends_since=row.accepted_at if row is not None and row.status == "accepted" else None,
    )


@router.get("/avatars/{version}", responses={200: {"content": {"image/jpeg": {}}}, 404: {}})
async def avatar(version: str, session: SessionDep) -> Response:
    """
    Foto pela versão (um código aleatório de 128 bits que muda a cada foto). Só quem recebeu a
    versão numa resposta autorizada (busca, perfil, amigos) sabe o endereço.
    """
    if len(version) != 32 or not all(ch in "0123456789abcdef" for ch in version):
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Sem foto."})
    row = await session.scalar(
        select(UserAvatar).join(User, User.id == UserAvatar.user_id).where(User.avatar_version == version)
    )
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Sem foto."})
    return Response(
        content=row.data,
        media_type=row.content_type,
        headers={"Cache-Control": "private, max-age=86400, immutable"},
    )


@router.get("/friends", response_model=FriendsOut)
async def my_friends(user: SocialUser, session: SessionDep) -> FriendsOut:
    """Amigos, pedidos recebidos e pedidos enviados (os mais novos primeiro)."""
    rows = list(
        await session.scalars(
            select(Friendship)
            .where(or_(Friendship.user_low == user.id, Friendship.user_high == user.id))
            .order_by(Friendship.created_at.desc())
        )
    )
    other = {r.id: (r.user_high if r.user_low == user.id else r.user_low) for r in rows}
    people = {
        u.id: u
        for u in await session.scalars(
            select(User).where(User.id.in_(list(other.values())), User.suspended_at.is_(None))
        )
    }
    out = FriendsOut(friends=[], incoming=[], outgoing=[])
    for row in rows:
        person = people.get(other[row.id])
        if person is None:
            continue
        relation = relation_of(user.id, person.id, row)
        base = public(person, relation).model_dump()
        if relation == "friend":
            out.friends.append(FriendOut(**base, since=row.accepted_at or row.created_at))
        elif relation == "incoming":
            out.incoming.append(FriendRequestOut(**base, at=row.created_at))
        else:
            out.outgoing.append(FriendRequestOut(**base, at=row.created_at))
    out.friends.sort(key=lambda f: f.name.lower())
    return out


@router.post("/friends/requests", response_model=PublicUserOut)
async def send_request(
    body: FriendRequestIn, request: Request, user: SocialUser, session: SessionDep, settings: SettingsDep
) -> PublicUserOut:
    """
    Mandar pedido de amizade. Se a outra pessoa já tinha mandado um para você, vira amizade.
    """
    target = await find(session, user, body.public_id)
    if target.id == user.id:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, detail={"message": "Esse é o seu próprio ID."}
        )
    row = await link(session, user.id, target.id)
    if row is not None:
        if row.status == "accepted":
            raise HTTPException(status.HTTP_409_CONFLICT, detail={"message": "Vocês já são amigos."})
        if row.requester_id == user.id:
            raise HTTPException(status.HTTP_409_CONFLICT, detail={"message": "Você já mandou um pedido."})
        # A outra pessoa já tinha pedido: aceitar.
        await check_friends_limit(session, settings, user, target)
        row.status = "accepted"
        row.accepted_at = utcnow()
        await session.commit()
        return public(target, "friend")

    limiter: LoginLimiter = request.app.state.friend_limiter
    key = str(user.id)
    if (wait := limiter.retry_after(key)) is not None:
        raise too_many_attempts(wait)
    pending = await session.scalar(
        select(func.count())
        .select_from(Friendship)
        .where(Friendship.requester_id == user.id, Friendship.status == "pending")
    )
    if int(pending or 0) >= settings.friend_pending_max:
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            detail={
                "message": "Você tem pedidos demais esperando resposta. Cancele alguns antes de mandar outro."
            },
        )
    await check_friends_limit(session, settings, user, target)

    low, high = pair(user.id, target.id)
    session.add(Friendship(user_low=low, user_high=high, requester_id=user.id, status="pending"))
    try:
        await session.commit()
    except IntegrityError as error:
        # Os dois mandaram ao mesmo tempo: o banco guarda um só.
        await session.rollback()
        raise HTTPException(
            status.HTTP_409_CONFLICT, detail={"message": "Já existe um pedido entre vocês. Atualize a lista."}
        ) from error
    limiter.fail(key)
    return public(target, "outgoing")


async def check_friends_limit(session: AsyncSession, settings: SettingsDep, *people: User) -> None:
    for person in people:
        if await count_friends(session, person.id) >= settings.friends_max:
            whose = "Você chegou" if person is people[0] else "Essa pessoa chegou"
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                detail={"message": f"{whose} ao máximo de {settings.friends_max} amigos."},
            )


@router.post("/friends/requests/{public_id}/accept", response_model=PublicUserOut)
async def accept_request(
    public_id: int, user: SocialUser, session: SessionDep, settings: SettingsDep
) -> PublicUserOut:
    target = await find(session, user, public_id)
    row = await link(session, user.id, target.id)
    if row is None or row.status != "pending" or row.requester_id == user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Pedido não encontrado."})
    await check_friends_limit(session, settings, user, target)
    row.status = "accepted"
    row.accepted_at = utcnow()
    await session.commit()
    return public(target, "friend")


@router.delete("/friends/requests/{public_id}", status_code=status.HTTP_204_NO_CONTENT)
async def drop_request(public_id: int, user: SocialUser, session: SessionDep) -> Response:
    """Recusar um pedido recebido ou cancelar um enviado."""
    target = await find(session, user, public_id)
    row = await link(session, user.id, target.id)
    if row is None or row.status != "pending":
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Pedido não encontrado."})
    await session.delete(row)
    await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete("/friends/{public_id}", status_code=status.HTTP_204_NO_CONTENT)
async def unfriend(public_id: int, user: SocialUser, session: SessionDep) -> Response:
    """Desfazer a amizade (a outra pessoa não é avisada)."""
    target = await find(session, user, public_id)
    row = await link(session, user.id, target.id)
    if row is None or row.status != "accepted":
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Vocês não são amigos."})
    await session.delete(row)
    await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/users/{public_id}/block", status_code=status.HTTP_204_NO_CONTENT)
async def block(public_id: int, user: CurrentUser, session: SessionDep) -> Response:
    """
    Bloquear: desfaz amizade e pedidos, e as duas contas somem uma para a outra. Vale para
    qualquer conta (mesmo sem CPF), para a pessoa poder se proteger sempre.
    """
    target = await session.scalar(select(User).where(User.public_id == public_id))
    if target is None or target.id == user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": NOT_FOUND})
    low, high = pair(user.id, target.id)
    await session.execute(delete(Friendship).where(Friendship.user_low == low, Friendship.user_high == high))
    if await session.get(UserBlock, (user.id, target.id)) is None:
        session.add(UserBlock(blocker_id=user.id, blocked_id=target.id))
    await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete("/users/{public_id}/block", status_code=status.HTTP_204_NO_CONTENT)
async def unblock(public_id: int, user: CurrentUser, session: SessionDep) -> Response:
    target = await session.scalar(select(User).where(User.public_id == public_id))
    if target is not None:
        await session.execute(
            delete(UserBlock).where(UserBlock.blocker_id == user.id, UserBlock.blocked_id == target.id)
        )
        await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/me/blocks", response_model=list[BlockedOut])
async def my_blocks(user: CurrentUser, session: SessionDep) -> list[BlockedOut]:
    rows = await session.execute(
        select(User, UserBlock.created_at)
        .join(UserBlock, UserBlock.blocked_id == User.id)
        .where(UserBlock.blocker_id == user.id)
        .order_by(UserBlock.created_at.desc())
    )
    return [BlockedOut(public_id=u.public_id, name=u.name, username=u.username, since=at) for u, at in rows]
