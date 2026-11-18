"""Perfil editável: nome de usuário, "sobre você" e foto.

Revision ID: 0007
Revises: 0006
Create Date: 2026-11-18
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0007"
down_revision: str | None = "0006"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("users") as batch:
        batch.add_column(sa.Column("username", sa.String(20), nullable=True))
        batch.add_column(sa.Column("bio", sa.String(160), nullable=True))
        batch.add_column(sa.Column("avatar_version", sa.String(32), nullable=True))
        batch.create_unique_constraint("uq_users_username", ["username"])
    op.create_table(
        "user_avatars",
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("content_type", sa.String(32), nullable=False),
        sa.Column("data", sa.LargeBinary(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("user_id", name="pk_user_avatars"),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name="fk_user_avatars_user_id_users", ondelete="CASCADE"
        ),
    )


def downgrade() -> None:
    op.drop_table("user_avatars")
    with op.batch_alter_table("users") as batch:
        batch.drop_constraint("uq_users_username", type_="unique")
        batch.drop_column("avatar_version")
        batch.drop_column("bio")
        batch.drop_column("username")
