"""Amigos e CPF: ID público, CPF único por conta (só a impressão), tentativas de conta
duplicada, suspensão, amizades e bloqueios.

Revision ID: 0011
Revises: 0010
Create Date: 2026-12-01
"""

import secrets
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0011"
down_revision: str | None = "0010"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

PUBLIC_ID_MIN = 100_000_000
PUBLIC_ID_MAX = 999_999_999


def _fill_public_ids() -> None:
    """Contas que já existem ganham um ID público aleatório (sem repetir)."""
    users = sa.table("users", sa.column("id", sa.Uuid()), sa.column("public_id", sa.Integer()))
    conn = op.get_bind()
    ids = [row[0] for row in conn.execute(sa.select(users.c.id))]
    rng = secrets.SystemRandom()
    used: set[int] = set()
    for user_id in ids:
        value = rng.randint(PUBLIC_ID_MIN, PUBLIC_ID_MAX)
        while value in used:
            value = rng.randint(PUBLIC_ID_MIN, PUBLIC_ID_MAX)
        used.add(value)
        conn.execute(sa.update(users).where(users.c.id == user_id).values(public_id=value))


def upgrade() -> None:
    op.create_table(
        "document_attempts",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("owner_id", sa.Uuid(), nullable=True),
        sa.Column("kind", sa.String(length=8), nullable=False),
        sa.Column("digest", sa.String(length=64), nullable=False),
        sa.Column("outcome", sa.String(length=16), nullable=False),
        sa.Column("ip", sa.String(length=64), nullable=True),
        sa.Column("at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("outcome IN ('duplicate', 'locked')", name=op.f("ck_document_attempts_outcome")),
        sa.ForeignKeyConstraint(
            ["owner_id"], ["users.id"], name=op.f("fk_document_attempts_owner_id_users"), ondelete="SET NULL"
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_document_attempts_user_id_users"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_document_attempts")),
    )
    with op.batch_alter_table("document_attempts", schema=None) as batch_op:
        batch_op.create_index(batch_op.f("ix_document_attempts_at"), ["at"], unique=False)
        batch_op.create_index(batch_op.f("ix_document_attempts_digest"), ["digest"], unique=False)
        batch_op.create_index(batch_op.f("ix_document_attempts_owner_id"), ["owner_id"], unique=False)
        batch_op.create_index(batch_op.f("ix_document_attempts_user_id"), ["user_id"], unique=False)

    op.create_table(
        "friendships",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_low", sa.Uuid(), nullable=False),
        sa.Column("user_high", sa.Uuid(), nullable=False),
        sa.Column("requester_id", sa.Uuid(), nullable=False),
        sa.Column("status", sa.String(length=10), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("accepted_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint("status IN ('pending', 'accepted')", name=op.f("ck_friendships_status")),
        sa.ForeignKeyConstraint(
            ["user_high"], ["users.id"], name=op.f("fk_friendships_user_high_users"), ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["user_low"], ["users.id"], name=op.f("fk_friendships_user_low_users"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_friendships")),
        sa.UniqueConstraint("user_low", "user_high", name=op.f("uq_friendships_user_low")),
    )
    with op.batch_alter_table("friendships", schema=None) as batch_op:
        batch_op.create_index(batch_op.f("ix_friendships_user_high"), ["user_high"], unique=False)

    op.create_table(
        "user_blocks",
        sa.Column("blocker_id", sa.Uuid(), nullable=False),
        sa.Column("blocked_id", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["blocked_id"], ["users.id"], name=op.f("fk_user_blocks_blocked_id_users"), ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["blocker_id"], ["users.id"], name=op.f("fk_user_blocks_blocker_id_users"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("blocker_id", "blocked_id", name=op.f("pk_user_blocks")),
    )
    with op.batch_alter_table("user_blocks", schema=None) as batch_op:
        batch_op.create_index(batch_op.f("ix_user_blocks_blocked_id"), ["blocked_id"], unique=False)

    # ID público: entra vazio, as contas que já existem ganham um, e só então fica obrigatório.
    with op.batch_alter_table("users", schema=None) as batch_op:
        batch_op.add_column(sa.Column("public_id", sa.Integer(), nullable=True))
        batch_op.add_column(sa.Column("document_digest", sa.String(length=64), nullable=True))
        batch_op.add_column(sa.Column("document_hint", sa.String(length=2), nullable=True))
        batch_op.add_column(sa.Column("document_added_at", sa.DateTime(timezone=True), nullable=True))
        batch_op.add_column(sa.Column("suspended_at", sa.DateTime(timezone=True), nullable=True))
        batch_op.add_column(sa.Column("suspended_reason", sa.String(length=200), nullable=True))
    _fill_public_ids()
    with op.batch_alter_table("users", schema=None) as batch_op:
        batch_op.alter_column("public_id", existing_type=sa.Integer(), nullable=False)
        batch_op.create_unique_constraint(batch_op.f("uq_users_document_digest"), ["document_digest"])
        batch_op.create_unique_constraint(batch_op.f("uq_users_public_id"), ["public_id"])
        # A foto dos amigos é buscada pela versão (routers/friends.py).
        batch_op.create_index(batch_op.f("ix_users_avatar_version"), ["avatar_version"], unique=False)


def downgrade() -> None:
    with op.batch_alter_table("users", schema=None) as batch_op:
        batch_op.drop_index(batch_op.f("ix_users_avatar_version"))
        batch_op.drop_constraint(batch_op.f("uq_users_public_id"), type_="unique")
        batch_op.drop_constraint(batch_op.f("uq_users_document_digest"), type_="unique")
        batch_op.drop_column("suspended_reason")
        batch_op.drop_column("suspended_at")
        batch_op.drop_column("document_added_at")
        batch_op.drop_column("document_hint")
        batch_op.drop_column("document_digest")
        batch_op.drop_column("public_id")

    with op.batch_alter_table("user_blocks", schema=None) as batch_op:
        batch_op.drop_index(batch_op.f("ix_user_blocks_blocked_id"))
    op.drop_table("user_blocks")

    with op.batch_alter_table("friendships", schema=None) as batch_op:
        batch_op.drop_index(batch_op.f("ix_friendships_user_high"))
    op.drop_table("friendships")

    with op.batch_alter_table("document_attempts", schema=None) as batch_op:
        batch_op.drop_index(batch_op.f("ix_document_attempts_user_id"))
        batch_op.drop_index(batch_op.f("ix_document_attempts_owner_id"))
        batch_op.drop_index(batch_op.f("ix_document_attempts_digest"))
        batch_op.drop_index(batch_op.f("ix_document_attempts_at"))
    op.drop_table("document_attempts")
