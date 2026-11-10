"""Painel: perfis da especificação, catálogo de conteúdo com revisão e registro de auditoria.

Revision ID: 0002
Revises: 0001
Create Date: 2026-11-10
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

JSON_TYPE = sa.JSON().with_variant(postgresql.JSONB(), "postgresql")
NULLABLE_JSON = sa.JSON(none_as_null=True).with_variant(postgresql.JSONB(none_as_null=True), "postgresql")

OLD_ROLES = "role IN ('student', 'guardian', 'editor', 'admin')"
NEW_ROLES = (
    "role IN ('student', 'guardian', 'teacher', 'editor', 'reviewer', 'moderator', 'support', 'admin')"
)


def upgrade() -> None:
    # O SQLite não troca CHECK no lugar: o modo batch recria a tabela com a regra nova.
    with op.batch_alter_table("users") as batch:
        batch.drop_constraint("ck_users_role", type_="check")
        batch.create_check_constraint("ck_users_role", NEW_ROLES)

    op.create_table(
        "content_items",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("kind", sa.String(32), nullable=False),
        sa.Column("ref", sa.String(128), nullable=False),
        sa.Column("title", sa.String(200), nullable=False),
        sa.Column("status", sa.String(16), nullable=False),
        sa.Column("draft_data", JSON_TYPE, nullable=False),
        sa.Column("published_data", NULLABLE_JSON, nullable=True),
        sa.Column("published_title", sa.String(200), nullable=True),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("review_note", sa.String(1000), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_by", sa.Uuid(), nullable=True),
        sa.Column("published_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("published_by", sa.Uuid(), nullable=True),
        sa.PrimaryKeyConstraint("id", name="pk_content_items"),
        sa.UniqueConstraint("kind", "ref", name="uq_content_items_kind_ref"),
        sa.CheckConstraint(
            "kind IN ('lesson', 'assessment', 'game_level', 'term', 'profession', 'quick_challenge')",
            name="ck_content_items_kind",
        ),
        sa.CheckConstraint(
            "status IN ('draft', 'review', 'published', 'archived')", name="ck_content_items_status"
        ),
        sa.ForeignKeyConstraint(
            ["updated_by"], ["users.id"], name="fk_content_items_updated_by_users", ondelete="SET NULL"
        ),
        sa.ForeignKeyConstraint(
            ["published_by"], ["users.id"], name="fk_content_items_published_by_users", ondelete="SET NULL"
        ),
    )

    op.create_table(
        "audit_log",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("actor_id", sa.Uuid(), nullable=True),
        sa.Column("actor_email", sa.String(254), nullable=True),
        sa.Column("action", sa.String(48), nullable=False),
        sa.Column("target_type", sa.String(32), nullable=False),
        sa.Column("target_id", sa.String(160), nullable=False),
        sa.Column("details", JSON_TYPE, nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_audit_log"),
        sa.ForeignKeyConstraint(
            ["actor_id"], ["users.id"], name="fk_audit_log_actor_id_users", ondelete="SET NULL"
        ),
    )
    op.create_index("ix_audit_log_at", "audit_log", ["at"])
    op.create_index("ix_audit_log_actor_id", "audit_log", ["actor_id"])


def downgrade() -> None:
    op.drop_index("ix_audit_log_actor_id", table_name="audit_log")
    op.drop_index("ix_audit_log_at", table_name="audit_log")
    op.drop_table("audit_log")
    op.drop_table("content_items")
    # Perfis novos voltam para o mais próximo que existia antes.
    op.execute("UPDATE users SET role = 'editor' WHERE role IN ('teacher', 'reviewer')")
    op.execute("UPDATE users SET role = 'student' WHERE role IN ('moderator', 'support')")
    with op.batch_alter_table("users") as batch:
        batch.drop_constraint("ck_users_role", type_="check")
        batch.create_check_constraint("ck_users_role", OLD_ROLES)
